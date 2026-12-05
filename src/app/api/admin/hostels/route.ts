// Path: src/app/api/admin/hostels/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { runAfterResponse } from "@/lib/background";
import { db } from "@/lib/db";
import { recordAdminAudit } from "@/lib/admin-audit";
import { sendEmail } from "@/lib/email";
import { listingApprovedEmail, listingSuspendedEmail } from "@/lib/email-templates/listing-status";
import { indexSingleHostel, removeHostelIndex } from "@/lib/typesense-sync";
import { createNotification } from "@/lib/notifications";
import { getSafeErrorSummary } from "@/lib/safe-error";
import { z } from "zod";
import { readBoundedJson } from "@/lib/bounded-json";
import { rateLimit } from "@/lib/rate-limit";
import { reevaluateAvailabilityAlertsForHostel } from "@/lib/availability-alerts";
import { lockAvailabilityInventory } from "@/lib/room-availability-service";

const schema = z.object({
  hostelId: z.string().cuid(),
  action:   z.enum(["verify", "suspend", "activate"]),
  reason:   z.string().max(500).optional(),
  verification: z.object({
    ownerAuthorityChecked: z.boolean(),
    locationChecked: z.boolean(),
    listingDetailsChecked: z.boolean(),
    photosChecked: z.boolean(),
    notes: z.string().max(2_000).optional(),
  }).optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "listings.moderate");
  if (denied) return denied;

  const moderationLimit = await rateLimit(`admin-hostel-moderation:${session.user.id}`, {
    limit: 30,
    windowMs: 60_000,
  });
  if (!moderationLimit.ok) {
    return NextResponse.json(
      { error: "Too many listing moderation actions. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((moderationLimit.resetAt - Date.now()) / 1000))) },
      },
    );
  }

  const body = await readBoundedJson(req, 2_048);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { hostelId, action, reason } = parsed.data;
  const verification = parsed.data.verification;
  if (action === "verify" && (!verification || ![
    verification.ownerAuthorityChecked,
    verification.locationChecked,
    verification.listingDetailsChecked,
    verification.photosChecked,
  ].every(Boolean))) {
    return NextResponse.json(
      { error: "Complete every verification check before publishing the verified badge." },
      { status: 400 },
    );
  }

  // Featured placement is a deliberate choice about reviewed, live content. Every
  // admin status change therefore clears it: a suspended listing must not keep a
  // slot, and a listing that comes back (after an owner edit or a suspension) has
  // to be featured again on purpose rather than silently regaining its slot.
  const data: Record<string, unknown> =
    action === "verify"   ? { verified: true, status: "ACTIVE", featured: false } :
    action === "suspend"  ? { status: "SUSPENDED", featured: false } :
                            { status: "ACTIVE", featured: false };

  try {
    const hostel = await db.hostel.findUnique({
      where: { id: hostelId },
      select: {
        id:       true,
        status:   true,
        verified: true,
        name:     true,
        owner: {
          select: {
            id:    true,  // needed to address the in-app notification
            email: true,
            name:  true,
          },
        },
      },
    });

    if (!hostel) {
      return NextResponse.json({ error: "Hostel not found." }, { status: 404 });
    }

    const actionAllowed =
      (action === "verify" && hostel.status === "PENDING_REVIEW") ||
      (action === "suspend" && (hostel.status === "PENDING_REVIEW" || hostel.status === "ACTIVE")) ||
      (action === "activate" && hostel.status === "SUSPENDED");
    if (!actionAllowed) {
      return NextResponse.json(
        { error: "This listing has already changed. Refresh the moderation queue and try again." },
        { status: 409 },
      );
    }

    const changed = action === "verify"
      ? await db.$transaction(async (tx) => {
          await lockAvailabilityInventory(tx, hostelId);
          const result = await tx.hostel.updateMany({
            where: { id: hostelId, status: "PENDING_REVIEW" },
            data,
          });
          if (result.count !== 1) return false;
          await tx.hostelVerificationReview.create({
            data: {
              hostelId,
              reviewedById: session.user.id,
              ownerAuthorityChecked: verification!.ownerAuthorityChecked,
              locationChecked: verification!.locationChecked,
              listingDetailsChecked: verification!.listingDetailsChecked,
              photosChecked: verification!.photosChecked,
              notes: verification!.notes?.trim() || null,
            },
          });
          return true;
        })
      : await db.$transaction(async (tx) => {
          await lockAvailabilityInventory(tx, hostelId);
          const result = await tx.hostel.updateMany({
            where: { id: hostelId, status: hostel.status },
            data,
          });
          if (result.count !== 1) return false;
          return true;
        });
    if (!changed) {
      return NextResponse.json(
        { error: "This listing has already changed. Refresh the moderation queue and try again." },
        { status: 409 },
      );
    }

    await reevaluateAvailabilityAlertsForHostel(hostelId, {
      includeAllSearchAlerts: true,
    });

    await recordAdminAudit({
      actorId: session.user.id,
      action: action === "verify" ? "listing.verify" : action === "suspend" ? "listing.suspend" : "listing.activate",
      targetType: "hostel",
      targetId: hostel.id,
      detail: reason ?? null,
    });

    // -- Typesense sync --
    if (action === "verify" || action === "activate") {
      void runAfterResponse("search.index_hostel", () => indexSingleHostel(hostel.id));
    } else if (action === "suspend") {
      void runAfterResponse("search.remove_hostel", () => removeHostelIndex(hostel.id));
    }

    // -- Email + in-app notification --
    // The email runs after the response; the in-app notification is a quick
    // database write that is awaited. Neither can fail the admin action, because
    // the database is already updated at this point.
    if (action === "verify" || action === "activate") {
      void runAfterResponse("email.listing_approved", () =>
        sendEmail(
          listingApprovedEmail({
            ownerEmail: hostel.owner.email,
            ownerName:  hostel.owner.name,
            hostelName: hostel.name,
            hostelId:   hostel.id,
            status:     "APPROVED",
          }),
        ),
      );

      await createNotification({
        userId:   hostel.owner.id,
        type:     "HOSTEL_APPROVED",
        title:    "Listing approved 🎉",
        message:  `Your hostel "${hostel.name}" is now live and visible to students.`,
        hostelId: hostel.id,
      });
    } else if (action === "suspend") {
      void runAfterResponse("email.listing_suspended", () =>
        sendEmail(
          listingSuspendedEmail({
            ownerEmail: hostel.owner.email,
            ownerName:  hostel.owner.name,
            hostelName: hostel.name,
            hostelId:   hostel.id,
            status:     "SUSPENDED",
            reason:     reason,
          }),
        ),
      );

      await createNotification({
        userId:   hostel.owner.id,
        type:     "HOSTEL_REJECTED",
        title:    "Listing suspended",
        message:  `Your hostel "${hostel.name}" has been suspended. Check your email for details and next steps.`,
        hostelId: hostel.id,
      });
    }

    return NextResponse.json({
      data: {
        id:       hostel.id,
        status:   data.status,
        verified: action === "verify" ? true : hostel.verified,
      },
    });
  } catch (err) {
    console.error("[PATCH /api/admin/hostels]", getSafeErrorSummary(err));
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

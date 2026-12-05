// Path: src/app/api/admin/hostels/[id]/featured/route.ts
import { z } from "zod";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { runAfterResponse } from "@/lib/background";
import { db } from "@/lib/db";
import { MAX_FEATURED_LISTINGS } from "@/lib/featured-listings";
import { recordAdminAudit } from "@/lib/admin-audit";
import { readBoundedJson } from "@/lib/bounded-json";
import { rateLimit } from "@/lib/rate-limit";
import { isBoundedRouteParam } from "@/lib/route-params";
import { getSafeErrorSummary } from "@/lib/safe-error";
import { indexSingleHostel } from "@/lib/typesense-sync";

const bodySchema = z.object({ featured: z.boolean() });

/**
 * POST /api/admin/hostels/:id/featured  { featured: boolean }
 *
 * Only live (ACTIVE) listings can be featured. Turning it off is always allowed,
 * so a listing that was suspended while featured can still be cleaned up by
 * reactivating it first.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "listings.moderate");
  if (denied) return denied;

  const limit = await rateLimit(`admin-featured:${session.user.id}`, {
    limit: 30,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many featured changes. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) },
      },
    );
  }

  const { id } = await params;
  if (!isBoundedRouteParam(id)) {
    return NextResponse.json({ error: "Invalid listing." }, { status: 400 });
  }

  const bounded = await readBoundedJson(req, 512);
  if (!bounded.ok) {
    return NextResponse.json({ error: bounded.error }, { status: bounded.status });
  }
  const body = bodySchema.safeParse(bounded.data);
  if (!body.success) {
    return NextResponse.json({ error: "featured must be true or false." }, { status: 400 });
  }
  const { featured } = body.data;

  try {
    const hostel = await db.hostel.findUnique({
      where: { id },
      select: { id: true, status: true, featured: true },
    });
    if (!hostel) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    if (featured && hostel.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Only live listings can be featured." },
        { status: 409 },
      );
    }
    if (hostel.featured === featured) {
      return NextResponse.json(
        { error: featured ? "This listing is already featured." : "This listing is not featured." },
        { status: 409 },
      );
    }

    if (featured) {
      const current = await db.hostel.count({ where: { featured: true, status: "ACTIVE" } });
      if (current >= MAX_FEATURED_LISTINGS) {
        return NextResponse.json(
          {
            error: `${MAX_FEATURED_LISTINGS} listings are already featured. Remove one first.`,
          },
          { status: 409 },
        );
      }
    }

    await db.hostel.update({ where: { id }, data: { featured } });

    await recordAdminAudit({
      actorId: session.user.id,
      action: featured ? "listing.feature" : "listing.unfeature",
      targetType: "hostel",
      targetId: id,
    });

    // Search carries the flag as a facet, so refresh it. The database is already
    // correct, so a failed re-index must not fail this request.
    if (hostel.status === "ACTIVE") {
      void runAfterResponse("search.index_hostel", () => indexSingleHostel(id));
    }

    return NextResponse.json({ data: { id, featured } });
  } catch (error) {
    console.error("[POST /api/admin/hostels/:id/featured]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not update this listing." }, { status: 500 });
  }
}

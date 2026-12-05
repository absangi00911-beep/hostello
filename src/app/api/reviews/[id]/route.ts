import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { runAfterResponse } from "@/lib/background";
import { db } from "@/lib/db";
import { recordAdminAudit } from "@/lib/admin-audit";
import { indexSingleHostel } from "@/lib/typesense-sync";
import { getSafeErrorSummary } from "@/lib/safe-error";
import { rateLimit } from "@/lib/rate-limit";
import { isBoundedRouteParam } from "@/lib/route-params";

async function readOptionalReason(req: NextRequest): Promise<string | null> {
  try {
    if (typeof req.text !== "function") return null;
    const text = await req.text();
    if (!text || text.length > 2_048) return null;
    const reason: unknown = (JSON.parse(text) as { reason?: unknown }).reason;
    if (typeof reason !== "string") return null;
    const trimmed = reason.trim();
    return trimmed.length >= 3 ? trimmed.slice(0, 500) : null;
  } catch {
    return null;
  }
}

/**
 * DELETE /api/reviews/[id]
 * Admins remove any review (moderation, audited). A student may remove only
 * their own review, which lets them write a fresh one afterwards.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const isAdmin = session.user.role === "ADMIN";
    if (!isAdmin && session.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (isAdmin) {
      const denied = await denyUnlessAdminCan(session, "reviews.moderate");
      if (denied) return denied;
    }

    const moderationLimit = await rateLimit(`${isAdmin ? "admin-review-delete" : "review-delete"}:${session.user.id}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!moderationLimit.ok) {
      return NextResponse.json(
        { error: "Too many review moderation actions. Try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((moderationLimit.resetAt - Date.now()) / 1000))) },
        },
      );
    }

    const { id } = await params;
    if (!isBoundedRouteParam(id)) {
      return NextResponse.json({ error: "Invalid review." }, { status: 400 });
    }
    // Optional: the admin page sends a short reason, older callers send nothing.
    const reason = await readOptionalReason(req);
    const deleted = await db.$transaction(async (tx) => {
      const review = await tx.review.findUnique({
        where: { id },
        select: { id: true, hostelId: true, rating: true, userId: true },
      });
      // A student asking for someone else's review gets the same answer as a
      // missing one, so ids cannot be probed.
      if (!review || (!isAdmin && review.userId !== session.user.id)) return null;

      await tx.review.delete({ where: { id: review.id } });

      const aggregate = await tx.review.aggregate({
        where: { hostelId: review.hostelId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      const reviewCount = typeof aggregate._count === "number"
        ? aggregate._count
        : aggregate._count.rating;

      await tx.hostel.update({
        where: { id: review.hostelId },
        data: {
          rating: aggregate._avg.rating ?? 0,
          reviewCount,
        },
      });

      return { hostelId: review.hostelId, rating: review.rating };
    });

    if (!deleted) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    if (isAdmin) {
      await recordAdminAudit({
        actorId: session.user.id,
        action: "review.delete",
        targetType: "review",
        targetId: id,
        detail: [
          typeof deleted.rating === "number" ? `${deleted.rating}-star review` : null,
          reason,
        ]
          .filter(Boolean)
          .join(" · ") || null,
      });
    }

    void runAfterResponse("search.index_hostel", () => indexSingleHostel(deleted.hostelId));

    return NextResponse.json({ message: "Review deleted." });
  } catch (err) {
    console.error("[DELETE /api/reviews/[id]]", getSafeErrorSummary(err));
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

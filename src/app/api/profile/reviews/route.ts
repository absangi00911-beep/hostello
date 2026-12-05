import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { parsePagination } from "@/lib/pagination";
import { rateLimit } from "@/lib/rate-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

/**
 * GET /api/profile/reviews
 *
 * The signed-in student's own reviews, newest first, with the hostel each one
 * is about and any reply from the owner. Students only; owners and admins have
 * /api/reviews/mine.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Student accounts only." }, { status: 403 });
    }

    const url = new URL(req.url);
    if (url.search.length > 1_024) {
      return NextResponse.json({ error: "Invalid review filters." }, { status: 400 });
    }
    const { page, limit, skip } = parsePagination(url.searchParams, { defaultLimit: 20, maxLimit: 50 });

    const readLimit = await rateLimit(`profile-reviews:${session.user.id}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!readLimit.ok) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((readLimit.resetAt - Date.now()) / 1000))) },
        },
      );
    }

    const where = { userId: session.user.id };
    const [reviews, total] = await Promise.all([
      db.review.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          cleanliness: true,
          location: true,
          value: true,
          safety: true,
          wouldRecommend: true,
          ownerReply: true,
          repliedAt: true,
          createdAt: true,
          updatedAt: true,
          hostel: { select: { id: true, name: true, slug: true, city: true } },
        },
      }),
      db.review.count({ where }),
    ]);

    return NextResponse.json({
      data: reviews,
      total,
      page,
      limit,
      hasMore: skip + reviews.length < total,
    });
  } catch (err) {
    console.error("[GET /api/profile/reviews]", getSafeErrorSummary(err));
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

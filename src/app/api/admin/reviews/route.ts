// Path: src/app/api/admin/reviews/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { parsePagination } from "@/lib/pagination";
import { getSafeErrorSummary } from "@/lib/safe-error";

/**
 * GET /api/admin/reviews?filter=all|low&search=&page=&limit=
 *
 * Newest reviews first. "low" is 1 and 2 stars, where abuse and disputes cluster.
 * Author emails are never returned; moderation needs the name and the words only.
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "reviews.moderate");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  if (req.nextUrl.search.length > 1_024) {
    return NextResponse.json({ error: "Query is too long." }, { status: 400 });
  }
  const filter = req.nextUrl.searchParams.get("filter") ?? "all";
  if (filter !== "all" && filter !== "low") {
    return NextResponse.json({ error: "Invalid filter." }, { status: 400 });
  }
  const search = (req.nextUrl.searchParams.get("search") ?? "").trim();
  if (search.length > 100) {
    return NextResponse.json({ error: "Search is too long." }, { status: 400 });
  }
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const where = {
    ...(filter === "low" ? { rating: { lte: 2 } } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { comment: { contains: search, mode: "insensitive" as const } },
            { hostel: { name: { contains: search, mode: "insensitive" as const } } },
            { user: { name: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  try {
    const [reviews, total] = await Promise.all([
      db.review.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take: limit,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          ownerReply: true,
          verified: true,
          createdAt: true,
          hostel: { select: { name: true, slug: true, city: true } },
          user: { select: { name: true } },
        },
      }),
      db.review.count({ where }),
    ]);

    const data = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      ownerReply: review.ownerReply,
      verified: review.verified,
      createdAt: review.createdAt.toISOString(),
      hostelName: review.hostel.name,
      hostelSlug: review.hostel.slug,
      city: review.hostel.city,
      authorName: review.user.name,
    }));

    return NextResponse.json(
      { data, total, page, limit, hasMore: skip + data.length < total },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/reviews]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load reviews." }, { status: 500 });
  }
}

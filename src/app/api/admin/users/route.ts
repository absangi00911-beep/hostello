// Path: src/app/api/admin/users/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { parsePagination } from "@/lib/pagination";
import { getSafeErrorSummary } from "@/lib/safe-error";

const ROLES = ["STUDENT", "OWNER", "ADMIN"] as const;

/** GET /api/admin/users?role=&search=&page=&limit= — account directory, newest first. */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "users.manage");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  if (req.nextUrl.search.length > 1_024) {
    return NextResponse.json({ error: "Query is too long." }, { status: 400 });
  }
  const role = req.nextUrl.searchParams.get("role");
  if (role && !(ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }
  const search = (req.nextUrl.searchParams.get("search") ?? "").trim();
  if (search.length > 100) {
    return NextResponse.json({ error: "Search is too long." }, { status: 400 });
  }
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams, {
    defaultLimit: 25,
    maxLimit: 50,
  });

  const where = {
    ...(role ? { role: role as (typeof ROLES)[number] } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  try {
    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          city: true,
          emailVerified: true,
          studentVerified: true,
          deletionRequestedAt: true,
          suspendedAt: true,
          suspendedReason: true,
          createdAt: true,
          _count: { select: { bookings: true, hostels: true } },
        },
      }),
      db.user.count({ where }),
    ]);

    const data = users.map(({ _count, emailVerified, deletionRequestedAt, suspendedAt, createdAt, ...user }) => ({
      ...user,
      emailVerified: emailVerified !== null,
      deletionRequested: deletionRequestedAt !== null,
      suspended: suspendedAt !== null,
      createdAt: createdAt.toISOString(),
      bookingCount: _count.bookings,
      hostelCount: _count.hostels,
    }));

    return NextResponse.json(
      { data, total, page, limit, hasMore: skip + data.length < total },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/users]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load users." }, { status: 500 });
  }
}

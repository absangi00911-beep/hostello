// Path: src/app/api/admin/users/[id]/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { isBoundedRouteParam } from "@/lib/route-params";
import { getSafeErrorSummary } from "@/lib/safe-error";

const RECENT = 10;

/**
 * GET /api/admin/users/:id
 *
 * Everything an admin needs to understand one account before acting on it:
 * the account itself, what it owns or booked, any suspension or deletion in
 * progress, and the admin actions already taken on it. Phone numbers, documents
 * and other people's contact details are never included.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "users.manage");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  const { id } = await params;
  if (!isBoundedRouteParam(id)) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  try {
    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        city: true,
        emailVerified: true,
        studentVerified: true,
        verificationStatus: true,
        createdAt: true,
        deletionRequestedAt: true,
        suspendedAt: true,
        suspendedReason: true,
        suspendedById: true,
      },
    });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const [bookings, bookingCount, hostels, hostelCount, reviewCount, deletionJob, audit] =
      await Promise.all([
        db.booking.findMany({
          where: { userId: id },
          orderBy: { createdAt: "desc" },
          take: RECENT,
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            checkIn: true,
            checkOut: true,
            total: true,
            hostel: { select: { name: true } },
          },
        }),
        db.booking.count({ where: { userId: id } }),
        db.hostel.findMany({
          where: { ownerId: id },
          orderBy: { createdAt: "desc" },
          take: RECENT,
          select: { id: true, name: true, status: true, featured: true, city: true },
        }),
        db.hostel.count({ where: { ownerId: id } }),
        db.review.count({ where: { userId: id } }),
        db.accountDeletionJob.findUnique({
          where: { userId: id },
          select: { status: true, lastErrorCode: true, createdAt: true },
        }),
        db.adminAuditEvent.findMany({
          where: { targetType: "user", targetId: id },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: RECENT,
          select: { id: true, action: true, actorId: true, detail: true, createdAt: true },
        }),
      ]);

    const nameIds = [
      ...new Set([
        ...audit.map((event) => event.actorId),
        ...(user.suspendedById ? [user.suspendedById] : []),
      ]),
    ];
    const names = nameIds.length
      ? await db.user.findMany({ where: { id: { in: nameIds } }, select: { id: true, name: true } })
      : [];
    const nameOf = new Map(names.map((entry) => [entry.id, entry.name]));

    return NextResponse.json(
      {
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          city: user.city,
          emailVerified: user.emailVerified !== null,
          studentVerified: user.studentVerified,
          verificationStatus: user.verificationStatus,
          createdAt: user.createdAt.toISOString(),
          deletionRequested: user.deletionRequestedAt !== null,
          suspended: user.suspendedAt !== null,
          suspendedReason: user.suspendedReason,
          suspendedAt: user.suspendedAt ? user.suspendedAt.toISOString() : null,
          suspendedByName: user.suspendedById ? (nameOf.get(user.suspendedById) ?? null) : null,
          deletionJob: deletionJob
            ? {
                status: deletionJob.status,
                reason: deletionJob.lastErrorCode,
                requestedAt: deletionJob.createdAt.toISOString(),
              }
            : null,
          counts: { bookings: bookingCount, hostels: hostelCount, reviews: reviewCount },
          bookings: bookings.map((booking) => ({
            id: booking.id,
            status: booking.status,
            paymentStatus: booking.paymentStatus,
            checkIn: booking.checkIn.toISOString(),
            checkOut: booking.checkOut.toISOString(),
            total: booking.total,
            hostelName: booking.hostel.name,
          })),
          hostels,
          history: audit.map((event) => ({
            id: event.id,
            action: event.action,
            actorName: nameOf.get(event.actorId) ?? null,
            detail: event.detail,
            createdAt: event.createdAt.toISOString(),
          })),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/users/:id]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load this user." }, { status: 500 });
  }
}

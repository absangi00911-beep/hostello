// Path: src/app/api/admin/follow-ups/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

const LIST_LIMIT = 25;
const LATE_PAYMENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * GET /api/admin/follow-ups
 *
 * Work the system could not finish by itself and that a person has to look at:
 *  - account deletions blocked by an unsettled payout, refund or booking
 *  - payment emails that exhausted their retries
 *  - recent late payments, with the outcome the system chose
 *
 * Read-only. No email addresses are returned: deletion jobs show the person's
 * name, emails show the template and hostel only.
 */
export async function GET() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "followups.view");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  try {
    const since = new Date(Date.now() - LATE_PAYMENT_WINDOW_MS);
    const [jobs, emails, latePayments, blockedTotal, deadTotal] = await Promise.all([
      db.accountDeletionJob.findMany({
        where: { status: "BLOCKED" },
        orderBy: { createdAt: "asc" },
        take: LIST_LIMIT,
        select: { id: true, userId: true, lastErrorCode: true, attemptCount: true, createdAt: true },
      }),
      db.paymentEmailOutbox.findMany({
        where: { status: "DEAD" },
        orderBy: { updatedAt: "desc" },
        take: LIST_LIMIT,
        select: {
          id: true,
          template: true,
          attemptCount: true,
          lastErrorCode: true,
          updatedAt: true,
          booking: { select: { hostel: { select: { name: true } } } },
        },
      }),
      db.latePaymentResolution.findMany({
        where: { recordedAt: { gte: since } },
        orderBy: { recordedAt: "desc" },
        take: LIST_LIMIT,
        select: {
          id: true,
          reason: true,
          outcome: true,
          amount: true,
          currency: true,
          recordedAt: true,
          booking: { select: { hostel: { select: { name: true } } } },
        },
      }),
      db.accountDeletionJob.count({ where: { status: "BLOCKED" } }),
      db.paymentEmailOutbox.count({ where: { status: "DEAD" } }),
    ]);

    const userIds = jobs.flatMap((job) => (job.userId ? [job.userId] : []));
    const users = userIds.length
      ? await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, role: true } })
      : [];
    const byId = new Map(users.map((user) => [user.id, user]));

    return NextResponse.json(
      {
        data: {
          blockedDeletions: {
            total: blockedTotal,
            items: jobs.map((job) => ({
              id: job.id,
              name: (job.userId && byId.get(job.userId)?.name) || null,
              role: (job.userId && byId.get(job.userId)?.role) || null,
              reason: job.lastErrorCode,
              attempts: job.attemptCount,
              requestedAt: job.createdAt.toISOString(),
            })),
          },
          deadEmails: {
            total: deadTotal,
            items: emails.map((email) => ({
              id: email.id,
              template: email.template,
              hostelName: email.booking?.hostel?.name ?? null,
              attempts: email.attemptCount,
              errorCode: email.lastErrorCode,
              failedAt: email.updatedAt.toISOString(),
            })),
          },
          latePayments: latePayments.map((row) => ({
            id: row.id,
            reason: row.reason,
            outcome: row.outcome,
            amount: row.amount,
            currency: row.currency,
            hostelName: row.booking?.hostel?.name ?? null,
            recordedAt: row.recordedAt.toISOString(),
          })),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/follow-ups]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load follow-ups." }, { status: 500 });
  }
}

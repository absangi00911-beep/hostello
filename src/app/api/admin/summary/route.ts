// Path: src/app/api/admin/summary/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

/**
 * GET /api/admin/summary
 *
 * One cheap round of counts that powers the admin navigation badges and the
 * overview's "needs attention" queue. Every count uses the same filter as the
 * page it links to, so a badge never promises items the page does not list.
 */
export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "overview.view");
  if (denied) return denied;

  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  try {
    const [
      pendingListings,
      pendingVerifications,
      reportedRoommatePosts,
      payoutsAwaitingApproval,
      payoutsAwaitingTransfer,
      openPaymentEvents,
      uncertainRefunds,
      blockedDeletions,
      deadPaymentEmails,
    ] = await Promise.all([
      db.hostel.count({ where: { status: "PENDING_REVIEW" } }),
      db.user.count({ where: { verificationStatus: "PENDING" } }),
      db.roommatePost.count({ where: { reports: { some: {} } } }),
      db.payout.count({ where: { status: "PENDING" } }),
      db.payout.count({ where: { status: "APPROVED" } }),
      db.safepayWebhookEvent.count({
        where: { status: { in: ["RETRYABLE", "RECONCILIATION_REQUIRED"] } },
      }),
      db.booking.count({ where: { refundState: "UNCERTAIN" } }),
      db.accountDeletionJob.count({ where: { status: "BLOCKED" } }),
      db.paymentEmailOutbox.count({ where: { status: "DEAD" } }),
    ]);

    return NextResponse.json(
      {
        data: {
          pendingListings,
          pendingVerifications,
          reportedRoommatePosts,
          payoutsAwaitingApproval,
          payoutsAwaitingTransfer,
          openPaymentEvents,
          uncertainRefunds,
          blockedDeletions,
          deadPaymentEmails,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[admin/summary] failed", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load the summary." }, { status: 500 });
  }
}

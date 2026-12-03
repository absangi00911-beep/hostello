// Path: src/app/api/cron/cancel-abandoned-payments/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyUpstashRequest } from "@/lib/verify-upstash";
import { runCronJob } from "@/lib/cron-utils";
import { createOperationalLogContext } from "@/lib/operational-logger";
import {
  lockAvailabilityInventory,
  releaseSeatHolds,
} from "@/lib/room-availability-service";
import { reevaluateAvailabilityAlertsForHostel } from "@/lib/availability-alerts";
import { UNPAID_BOOKING_HOLD_MS } from "@/lib/payment-window";

export const maxDuration = 60;
const BATCH_SIZE = 100;
const ABANDONED_AFTER_MS = UNPAID_BOOKING_HOLD_MS;

export async function POST(req: NextRequest) {
  try {
    await verifyUpstashRequest(req, { acceptBearerToken: true });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const logContext = createOperationalLogContext(req);
  return runCronJob("cancel-abandoned-payments", async () => {
    const olderThan = new Date(Date.now() - ABANDONED_AFTER_MS);
    let cancelled = 0;
    let holdsReleased = 0;

    // An unpaid booking is abandoned once the hold window has passed since it
    // was created and, if a payment has failed, since that failure too. A
    // failed payment stays retryable (and a retry flips the booking back to
    // PENDING but keeps paymentFailedAt), so the student gets a full window
    // after each failure. Failed bookings used to be skipped here, which kept
    // their seat hold forever.
    const abandonedClause = {
      status: "PENDING" as const,
      paymentStatus: { in: ["PENDING", "FAILED"] as ("PENDING" | "FAILED")[] },
      createdAt: { lt: olderThan },
      OR: [{ paymentFailedAt: null }, { paymentFailedAt: { lt: olderThan } }],
    };

    while (true) {
      const candidates = await db.booking.findMany({
        where: abandonedClause,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: BATCH_SIZE,
        select: { id: true, hostelId: true },
      });

      if (candidates.length === 0) break;

      // Recheck state in the update itself. A payment callback can win the race
      // after the read; in that case this booking must stay paid/confirmed and
      // its room must not be released by the cleanup job.
      const batchResult = await db.$transaction(async (tx) => {
        const hostelIds = [...new Set(candidates.map(({ hostelId }) => hostelId))];
        await lockAvailabilityInventory(tx, hostelIds);
        let batchCancelled = 0;
        let batchHoldsReleased = 0;
        const changedHostelIds = new Set<string>();

        for (const booking of candidates) {
          const result = await tx.booking.updateMany({
            where: { id: booking.id, ...abandonedClause },
            data: { status: "CANCELLED", paymentStatus: "FAILED" },
          });

          if (result.count === 0) continue;
          batchCancelled += result.count;
          const released = await releaseSeatHolds(tx, booking.id);
          batchHoldsReleased += released.count;
          changedHostelIds.add(booking.hostelId);
        }

        return {
          cancelled: batchCancelled,
          holdsReleased: batchHoldsReleased,
          hostelIds: [...changedHostelIds],
        };
      });

      cancelled += batchResult.cancelled;
      holdsReleased += batchResult.holdsReleased;
      for (const hostelId of batchResult.hostelIds) {
        await reevaluateAvailabilityAlertsForHostel(hostelId);
      }

      if (candidates.length < BATCH_SIZE) break;
    }

    return {
      message:       "Abandoned payments cancelled",
      count: cancelled,
      holdsReleased,
    };
  }, logContext);
}

// Path: src/lib/payment-window.ts

/**
 * How long a booking can sit unpaid before the cancel-abandoned-payments job
 * cancels it and releases its room. The job runs every five minutes, so the
 * cancellation lands 30 to 35 minutes after the booking is created.
 *
 * The cron route and the student-facing copy both read this, so what the page
 * promises can't drift from what the job does.
 */
export const UNPAID_BOOKING_HOLD_MINUTES = 30;
export const UNPAID_BOOKING_HOLD_MS = UNPAID_BOOKING_HOLD_MINUTES * 60 * 1000;

/**
 * True while the student still has to pay. Nothing has gone to the host yet:
 * a request reaches them, and their 24-hour clock starts, only once Safepay
 * confirms the payment.
 */
export function isAwaitingPayment(status: string, paymentStatus: string): boolean {
  return status === "PENDING" && (paymentStatus === "PENDING" || paymentStatus === "FAILED");
}

/** What the booking card calls a booking the moment it has been created. */
export function bookingOutcomeHeading(status: string, paymentStatus: string): string {
  return isAwaitingPayment(status, paymentStatus)
    ? "Booking created. Pay to send your request."
    : "Booking request received";
}

/**
 * The deadline, only while it applies. A failed payment restarts the clock
 * from the moment it failed (the cleanup job reads paymentFailedAt), so the
 * student can still retry, but the seat is not held indefinitely.
 */
export function unpaidHoldNote(status: string, paymentStatus: string): string | null {
  if (status !== "PENDING") return null;
  if (paymentStatus === "PENDING") {
    return `We hold your room for ${UNPAID_BOOKING_HOLD_MINUTES} minutes. If you haven't paid by then, the booking is cancelled.`;
  }
  if (paymentStatus === "FAILED") {
    return `Your payment didn't go through. You have ${UNPAID_BOOKING_HOLD_MINUTES} minutes to try again, then the booking is cancelled and the room is released.`;
  }
  return null;
}

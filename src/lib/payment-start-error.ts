// Path: src/lib/payment-start-error.ts
//
// What a student reads when "Pay now" can't start checkout. The server answers with a generic
// message on purpose (it must not leak internals), so the page decides what to say from the kind
// of failure. Nothing has been charged in any of these cases: the student was never redirected.

export const PAYMENT_NETWORK_MESSAGE =
  "We couldn't reach HostelLo. Check your connection and try again. You haven't been charged.";
export const PAYMENT_UNAVAILABLE_MESSAGE =
  "We couldn't start payment just now. You haven't been charged. Please try again in a moment.";
export const PAYMENT_RATE_LIMITED_MESSAGE =
  "Too many attempts. Please wait a minute, then try again.";
const PAYMENT_FALLBACK_MESSAGE = "Could not start secure checkout. Please try again.";

interface PaymentStartFailure {
  /** HTTP status of the response; leave out when the request never got an answer. */
  status?: number;
  /** The `error` text the server sent, if any. */
  serverMessage?: string | null;
}

export function describePaymentStartFailure({ status, serverMessage }: PaymentStartFailure): string {
  if (status === undefined) return PAYMENT_NETWORK_MESSAGE;
  if (status === 429) return PAYMENT_RATE_LIMITED_MESSAGE;
  if (status >= 500) return PAYMENT_UNAVAILABLE_MESSAGE;

  // 4xx answers are specific and actionable ("Booking is already paid."), so show them as sent.
  const message = serverMessage?.trim();
  return message ? message : PAYMENT_FALLBACK_MESSAGE;
}

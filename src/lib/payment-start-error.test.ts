import { describe, expect, it } from "vitest";
import {
  describePaymentStartFailure,
  PAYMENT_NETWORK_MESSAGE,
  PAYMENT_RATE_LIMITED_MESSAGE,
  PAYMENT_UNAVAILABLE_MESSAGE,
} from "./payment-start-error";

describe("describePaymentStartFailure", () => {
  it("says what to do when the server fails, instead of repeating its generic text", () => {
    const message = describePaymentStartFailure({ status: 500, serverMessage: "Payment setup failed." });

    expect(message).toBe(PAYMENT_UNAVAILABLE_MESSAGE);
    expect(message).toMatch(/haven't been charged/);
    expect(message).toMatch(/try again/i);
  });

  it("treats every 5xx the same, including gateway errors", () => {
    for (const status of [500, 502, 503, 504]) {
      expect(describePaymentStartFailure({ status })).toBe(PAYMENT_UNAVAILABLE_MESSAGE);
    }
  });

  it("explains a network failure, not the browser's raw 'Failed to fetch'", () => {
    expect(describePaymentStartFailure({})).toBe(PAYMENT_NETWORK_MESSAGE);
    expect(PAYMENT_NETWORK_MESSAGE).not.toMatch(/failed to fetch/i);
  });

  it("asks the student to wait when they are rate limited", () => {
    expect(describePaymentStartFailure({ status: 429, serverMessage: "Too many requests." })).toBe(
      PAYMENT_RATE_LIMITED_MESSAGE,
    );
  });

  it("shows specific 4xx answers exactly as the server sent them", () => {
    expect(describePaymentStartFailure({ status: 400, serverMessage: "Booking is already paid." })).toBe(
      "Booking is already paid.",
    );
    expect(describePaymentStartFailure({ status: 409, serverMessage: "  Booking changed. Please retry. " })).toBe(
      "Booking changed. Please retry.",
    );
  });

  it("falls back to a safe sentence when a 4xx carries no message", () => {
    expect(describePaymentStartFailure({ status: 400, serverMessage: "" })).toMatch(/try again/i);
    expect(describePaymentStartFailure({ status: 403, serverMessage: null })).toMatch(/try again/i);
  });
});

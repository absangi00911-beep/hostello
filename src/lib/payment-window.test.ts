import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  UNPAID_BOOKING_HOLD_MINUTES,
  UNPAID_BOOKING_HOLD_MS,
  bookingOutcomeHeading,
  isAwaitingPayment,
  unpaidHoldNote,
} from "./payment-window";

describe("unpaid booking hold window", () => {
  it("is 30 minutes, expressed consistently in minutes and milliseconds", () => {
    expect(UNPAID_BOOKING_HOLD_MINUTES).toBe(30);
    expect(UNPAID_BOOKING_HOLD_MS).toBe(30 * 60 * 1000);
  });

  it("is the same value the cancel-abandoned-payments job uses", () => {
    const route = readFileSync(
      "src/app/api/cron/cancel-abandoned-payments/route.ts",
      "utf8",
    );

    expect(route).toContain("UNPAID_BOOKING_HOLD_MS");
    expect(route).not.toMatch(/=\s*30\s*\*\s*60\s*\*\s*1000/);
  });
});

describe("isAwaitingPayment", () => {
  it("is true for a pending booking whose payment is pending or failed", () => {
    expect(isAwaitingPayment("PENDING", "PENDING")).toBe(true);
    expect(isAwaitingPayment("PENDING", "FAILED")).toBe(true);
  });

  it("is false once the student has paid, or the booking is no longer pending", () => {
    expect(isAwaitingPayment("PENDING", "PAID")).toBe(false);
    expect(isAwaitingPayment("CONFIRMED", "PAID")).toBe(false);
    expect(isAwaitingPayment("CANCELLED", "PENDING")).toBe(false);
  });
});

describe("bookingOutcomeHeading", () => {
  it("does not say the request was received before it has been paid for", () => {
    expect(bookingOutcomeHeading("PENDING", "PENDING")).toBe(
      "Booking created. Pay to send your request.",
    );
    expect(bookingOutcomeHeading("PENDING", "FAILED")).toBe(
      "Booking created. Pay to send your request.",
    );
  });

  it("keeps the received wording once payment is in", () => {
    expect(bookingOutcomeHeading("PENDING", "PAID")).toBe("Booking request received");
  });
});

describe("unpaidHoldNote", () => {
  it("states the deadline while payment is pending", () => {
    expect(unpaidHoldNote("PENDING", "PENDING")).toBe(
      "We hold your room for 30 minutes. If you haven't paid by then, the booking is cancelled.",
    );
  });

  it("stays quiet when no deadline applies", () => {
    // The cleanup job only cancels bookings whose payment is still pending.
    expect(unpaidHoldNote("PENDING", "FAILED")).toBeNull();
    expect(unpaidHoldNote("PENDING", "PAID")).toBeNull();
    expect(unpaidHoldNote("CONFIRMED", "PAID")).toBeNull();
    expect(unpaidHoldNote("CANCELLED", "PENDING")).toBeNull();
  });
});

describe("where the window is explained", () => {
  it("is shown on both the booking card and the booking page", () => {
    for (const file of [
      "src/components/hostel-detail/HostelBookingCard.tsx",
      "src/components/student/BookingDetailPage.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("unpaidHoldNote(");
    }
    expect(
      readFileSync("src/components/hostel-detail/HostelBookingCard.tsx", "utf8"),
    ).toContain("bookingOutcomeHeading(");
  });
});

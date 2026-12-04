import { describe, expect, it } from "vitest";

import { buildAttentionItems, pickNextStay } from "./dashboard-model";
import { daysUntil, firstName, formatDateRange, greetingFor, initials } from "./kit/format";
import {
  describeTripTiming,
  needsPayment,
  parseAlertsSummary,
  parseBookingsPage,
  parseUnreadConversations,
  tripPhase,
  type StudentBooking,
  type StudentProfile,
} from "./student-data";

const NOW = Date.parse("2026-12-03T10:00:00.000Z");

function booking(overrides: Partial<StudentBooking> = {}): StudentBooking {
  return {
    id: "b1",
    checkIn: "2027-01-10T00:00:00.000Z",
    checkOut: "2027-02-10T00:00:00.000Z",
    status: "CONFIRMED",
    paymentStatus: "PAID",
    months: 1,
    guests: 1,
    total: 12_000,
    hostel: { name: "Green View", slug: "green-view", coverImage: null, city: "Lahore" },
    ...overrides,
  };
}

const profile: StudentProfile = {
  name: "Ayesha Khan",
  email: "a@example.com",
  avatar: null,
  city: null,
  emailVerified: true,
  phone: null,
  hasPassword: true,
  phoneVerified: false,
  verificationStatus: "APPROVED",
  emailNotifications: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  counts: { bookings: 0, favorites: 0, reviews: 0, priceAlerts: 0 },
};

describe("date helpers", () => {
  it("counts whole UTC days", () => {
    expect(daysUntil("2026-12-04T00:00:00.000Z", NOW)).toBe(1);
    expect(daysUntil("2026-12-03T00:00:00.000Z", NOW)).toBe(0);
    expect(daysUntil("2026-12-01T00:00:00.000Z", NOW)).toBe(-2);
  });

  it("drops the repeated year in a range", () => {
    expect(formatDateRange("2026-11-02T00:00:00.000Z", "2026-12-02T00:00:00.000Z")).toBe("2 Nov – 2 Dec 2026");
    expect(formatDateRange("2026-12-20T00:00:00.000Z", "2027-01-20T00:00:00.000Z")).toBe("20 Dec 2026 – 20 Jan 2027");
  });

  it("greets by the hour in Pakistan time and builds names", () => {
    expect(greetingFor(new Date("2026-12-03T03:00:00.000Z"))).toBe("Good morning"); // 08:00 PKT
    expect(greetingFor(new Date("2026-12-03T08:00:00.000Z"))).toBe("Good afternoon"); // 13:00 PKT
    expect(greetingFor(new Date("2026-12-03T15:00:00.000Z"))).toBe("Good evening"); // 20:00 PKT
    expect(firstName("  Ayesha  Khan ")).toBe("Ayesha");
    expect(initials("ayesha khan")).toBe("AK");
  });
});

describe("trip phases", () => {
  it("classifies bookings against the clock", () => {
    expect(tripPhase(booking(), NOW)).toBe("upcoming");
    expect(tripPhase(booking({ checkIn: "2026-11-20T00:00:00.000Z", checkOut: "2026-12-20T00:00:00.000Z" }), NOW)).toBe("current");
    expect(tripPhase(booking({ checkIn: "2026-10-01T00:00:00.000Z", checkOut: "2026-11-01T00:00:00.000Z" }), NOW)).toBe("past");
    expect(tripPhase(booking({ status: "PENDING" }), NOW)).toBe("pending");
    expect(tripPhase(booking({ status: "CANCELLED" }), NOW)).toBe("cancelled");
    expect(tripPhase(booking({ status: "COMPLETED" }), NOW)).toBe("past");
  });

  it("describes timing in plain words", () => {
    expect(describeTripTiming(booking({ checkIn: "2026-12-04T00:00:00.000Z" }), NOW)).toBe("Starts tomorrow");
    expect(describeTripTiming(booking(), NOW)).toBe("Starts in 38 days");
    expect(describeTripTiming(booking({ status: "CANCELLED" }), NOW)).toBeNull();
  });

  it("only asks for payment on live bookings that are unpaid", () => {
    expect(needsPayment(booking({ status: "PENDING", paymentStatus: "PENDING" }))).toBe(true);
    expect(needsPayment(booking({ status: "PENDING", paymentStatus: "FAILED" }))).toBe(true);
    expect(needsPayment(booking({ paymentStatus: "PAID" }))).toBe(false);
    expect(needsPayment(booking({ status: "CANCELLED", paymentStatus: "PENDING" }))).toBe(false);
  });
});

describe("pickNextStay", () => {
  it("prefers a stay in progress, then the soonest upcoming, then a pending request", () => {
    const current = booking({ id: "now", checkIn: "2026-11-20T00:00:00.000Z", checkOut: "2026-12-20T00:00:00.000Z" });
    const soon = booking({ id: "soon", checkIn: "2027-01-05T00:00:00.000Z" });
    const later = booking({ id: "later", checkIn: "2027-03-05T00:00:00.000Z", checkOut: "2027-04-05T00:00:00.000Z" });
    const pending = booking({ id: "pending", status: "PENDING" });

    expect(pickNextStay([later, soon, current], NOW)?.id).toBe("now");
    expect(pickNextStay([later, soon], NOW)?.id).toBe("soon");
    expect(pickNextStay([pending], NOW)?.id).toBe("pending");
    expect(pickNextStay([booking({ status: "CANCELLED" })], NOW)).toBeNull();
    expect(pickNextStay([], NOW)).toBeNull();
  });
});

describe("buildAttentionItems", () => {
  const nothing = { profile: null, bookings: null, alerts: null, unread: null };

  it("returns nothing for sources that have not loaded", () => {
    expect(buildAttentionItems(nothing, NOW)).toEqual([]);
  });

  it("is empty when everything is in order", () => {
    expect(
      buildAttentionItems(
        { profile, bookings: [booking()], alerts: { total: 0, active: 0, matched: 0 }, unread: { conversations: 0 } },
        NOW,
      ),
    ).toEqual([]);
  });

  it("puts things the student must fix before good news", () => {
    const items = buildAttentionItems(
      {
        profile: { ...profile, verificationStatus: "REJECTED" },
        bookings: [booking({ id: "pay", status: "PENDING", paymentStatus: "PENDING" })],
        alerts: { total: 1, active: 1, matched: 1 },
        unread: { conversations: 2 },
      },
      NOW,
    );

    expect(items.map((item) => item.id)).toEqual(["pay-pay", "verify", "messages", "alerts"]);
    expect(items[0]).toMatchObject({ tone: "warning", href: "/bookings/pay", title: "Payment due" });
    expect(items[2].title).toBe("2 conversations with new messages");
  });

  it("nudges unverified students and flags an unconfirmed email", () => {
    const items = buildAttentionItems(
      { ...nothing, profile: { ...profile, verificationStatus: "NONE", emailVerified: false } },
      NOW,
    );

    expect(items.map((item) => item.id)).toEqual(["email", "verify"]);
  });
});

describe("response parsers", () => {
  it("accepts a valid bookings page and rejects bad dates", () => {
    const good = parseBookingsPage({
      data: [
        {
          id: "b1",
          checkIn: "2027-01-10T00:00:00.000Z",
          checkOut: "2027-02-10T00:00:00.000Z",
          status: "CONFIRMED",
          paymentStatus: "PAID",
          total: 12000,
          hostel: { name: "Green View", slug: "green-view", coverImage: null, city: "Lahore" },
        },
      ],
      page: 1,
      hasMore: false,
    });

    expect(good?.data[0]).toMatchObject({ paymentStatus: "PAID", total: 12000, months: null });
    expect(
      parseBookingsPage({
        data: [{ id: "b", checkIn: "2027-02-10T00:00:00.000Z", checkOut: "2027-01-10T00:00:00.000Z", status: "CONFIRMED", hostel: {} }],
        page: 1,
        hasMore: false,
      }),
    ).toBeNull();
  });

  it("summarises alerts and unread chats", () => {
    expect(
      parseAlertsSummary({
        total: 3,
        data: [
          { status: "ACTIVE", isMatched: true },
          { status: "ACTIVE", isMatched: false },
          { status: "EXPIRED", isMatched: true },
        ],
      }),
    ).toEqual({ total: 3, active: 2, matched: 1 });
    expect(parseUnreadConversations({ total: 4.9 })).toEqual({ conversations: 4 });
    expect(parseUnreadConversations({})).toBeNull();
  });
});

describe("payment hold wording", () => {
  it("tells students how long an unpaid seat is held", () => {
    const items = buildAttentionItems(
      {
        alerts: null,
        bookings: [booking({ status: "PENDING", paymentStatus: "PENDING" })],
        profile: null,
        unread: null,
      },
      NOW,
    );

    expect(items[0].detail).toContain("pay within 30 minutes");
  });
});

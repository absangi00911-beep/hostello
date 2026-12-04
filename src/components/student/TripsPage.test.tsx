import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TripsPage, TripsPageContent } from "./TripsPage";
import type { StudentBooking } from "./student-data";

// A fixed clock so "starts in N days" and the Upcoming / Past split are stable.
const NOW = Date.parse("2026-12-03T10:00:00.000Z");

function booking(overrides: Partial<StudentBooking> = {}): StudentBooking {
  return {
    id: "booking-1",
    checkIn: "2026-11-02T00:00:00.000Z",
    checkOut: "2026-12-02T00:00:00.000Z",
    status: "CONFIRMED",
    paymentStatus: "PAID",
    months: 1,
    guests: 1,
    total: 18_000,
    hostel: {
      name: "Gulberg Student Stay",
      slug: "gulberg-student-stay",
      coverImage: null,
      city: "Lahore",
    },
    ...overrides,
  };
}

function render(bookings: StudentBooking[], extra: { error?: string | null; hasMore?: boolean } = {}) {
  return renderToStaticMarkup(
    <TripsPageContent
      bookings={bookings}
      error={extra.error ?? null}
      hasMore={extra.hasMore ?? false}
      isLoading={false}
      isLoadingMore={false}
      now={NOW}
      onLoadMore={() => {}}
      onRetry={() => {}}
    />,
  );
}

describe("TripsPage", () => {
  it("renders an accessible initial loading state", () => {
    const markup = renderToStaticMarkup(<TripsPage />);

    expect(markup).toContain("Loading trips...");
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('aria-hidden="true"');
  });

  it("renders the booking's real dates, status, and hostel destination", () => {
    const markup = render([booking()]);

    expect(markup).toContain("Gulberg Student Stay");
    expect(markup).toContain("Lahore");
    expect(markup).toContain(">2 Nov<");
    expect(markup).toContain("2 Dec 2026");
    expect(markup).toContain("PKR 18,000");
    expect(markup).toContain('data-status="confirmed"');
    expect(markup).toContain("Confirmed");
    expect(markup).toContain('href="/bookings/booking-1"');
    expect(markup).toContain('href="/hostels/gulberg-student-stay"');
  });

  it("names the link from the visible hostel name and keeps no extra label", () => {
    const markup = render([booking()]);
    const link = markup.match(/<a[^>]*href="\/bookings\/booking-1"[^>]*>Gulberg Student Stay<\/a>/)?.[0];

    expect(link).toBeDefined();
    expect(link).not.toContain("aria-label");
  });

  it("groups trips as upcoming, past and cancelled with counts on the filters", () => {
    const markup = render([
      booking({ id: "future", checkIn: "2027-01-10T00:00:00.000Z", checkOut: "2027-02-10T00:00:00.000Z" }),
      booking({ id: "old" }),
      booking({ id: "gone", status: "CANCELLED" }),
    ]);

    expect(markup).toContain('aria-label="Filter trips"');
    expect(markup).toMatch(/aria-pressed="true"[^>]*>All<span[^>]*>3</);
    expect(markup).toMatch(/>Upcoming<span[^>]*>1</);
    expect(markup).toMatch(/>Past<span[^>]*>1</);
    expect(markup).toMatch(/>Cancelled<span[^>]*>1</);
    // Upcoming comes before past in the list.
    expect(markup.indexOf("/bookings/future")).toBeLessThan(markup.indexOf("/bookings/old"));
    expect(markup).toContain("Starts in 38 days");
  });

  it("puts a payment action on bookings that still need paying", () => {
    const markup = render([
      booking({
        id: "pay",
        status: "PENDING",
        paymentStatus: "PENDING",
        checkIn: "2027-01-10T00:00:00.000Z",
        checkOut: "2027-02-10T00:00:00.000Z",
      }),
    ]);

    expect(markup).toContain("Pay now");
    expect(markup).toContain("Payment due");
  });

  it("renders empty and error states for bookings", () => {
    const emptyMarkup = render([]);
    const errorMarkup = render([], { error: "Booking service unavailable." });

    expect(emptyMarkup).toContain("No trips yet");
    expect(errorMarkup).toContain('role="alert"');
    expect(errorMarkup).toContain("Booking service unavailable.");
    expect(errorMarkup).toContain("border-danger");
    expect(errorMarkup).toContain("text-danger");
  });

  it("keeps cancelled booking status distinct from semantic load errors", () => {
    const markup = render([booking({ status: "CANCELLED" })], {
      error: "Could not load additional trips.",
    });

    expect(markup).toMatch(/<span[^>]*data-status="cancelled"[^>]*>Cancelled<\/span>/);
    expect(markup).toContain("bg-warn-soft text-danger");
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Could not load additional trips.");
  });

  it("shows a Show more button only when another page exists", () => {
    expect(render([booking()], { hasMore: true })).toContain("Show more");
    expect(render([booking()])).not.toContain("Show more");
  });
});

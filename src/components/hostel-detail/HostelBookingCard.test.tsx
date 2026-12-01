import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  buildExactAvailabilityUrl,
  getMissingSelection,
  parseExactAvailability,
  parseBookingOutcome,
  HostelBookingCard,
} from "./HostelBookingCard";
import { HostelDateSelectionProvider } from "./HostelDateSelectionProvider";

describe("HostelBookingCard", () => {
  it("renders a fixed mobile reserve action that leads into date selection", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            {
              id: "room-1",
              name: "Twin room",
              pricePerMonth: 25000,
              capacity: 2,
            },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain('aria-label="Quick reserve"');
    expect(markup).toContain("hostel-booking-mobile-bar");
    expect(markup).toContain('type="button">Choose a room</button>');
    expect(markup).toContain(">Guests</span>");
  });

  it("keeps every booking control at least 44 pixels tall", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            {
              id: "room-1",
              name: "Twin room",
              pricePerMonth: 25000,
              capacity: 2,
            },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect([...markup.matchAll(/class="min-h-11 w-full/g)]).toHaveLength(4);
  });

  it("requires the student to choose a room instead of preselecting one", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            {
              id: "room-1",
              name: "Twin room",
              pricePerMonth: 25000,
              capacity: 2,
            },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toMatch(/<option[^>]*disabled[^>]*value=""[^>]*>Choose a room<\/option>/);
  });

  it("keeps the sticky card inside a wrapper that spans only the two content rows", () => {
    // Chrome constrains a sticky grid item to the whole grid, not its own row,
    // so a sticky <aside> placed directly in the page grid floats over the
    // full-width location and host sections below. The wrapper owns the grid
    // placement and spans rows 1-2; the card sticks inside it.
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Twin room", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );
    const wrapperClass =
      markup.match(/<div class="(hostel-booking-column[^"]*)"/)?.[1] ?? "";
    const asideClass = markup.match(/<aside[^>]*class="([^"]*)"/)?.[1] ?? "";

    expect(wrapperClass).toContain("[@media(min-width:901px)]:row-[1/span_2]");
    expect(wrapperClass).toContain("[@media(min-width:901px)]:self-stretch");
    expect(wrapperClass).toContain("[@media(min-width:721px)_and_(max-width:900px)]:row-[4]");
    expect(wrapperClass).toContain("[@media(max-width:720px)]:row-[2]");
    expect(asideClass).toContain("sticky");
    expect(asideClass).toContain("[@media(max-width:900px)]:static");
    expect(asideClass).not.toMatch(/(^|[\s:])(row|col)-\[/);
  });

  it("sticks below the 80px sticky header and never outgrows short desktop viewports", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Twin room", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain("sticky top-[6.5rem]");
    expect(markup).not.toContain("top-6 ");
    expect(markup).toContain("[@media(min-width:901px)]:max-h-[calc(100dvh-7.5rem)]");
    expect(markup).toContain("[@media(min-width:901px)]:overflow-y-auto");
  });

  it("explains payment, the 24-hour host window and refunds in plain language", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Twin room", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain("pay through Safepay to send your request");
    expect(markup).toContain("The host has 24 hours to confirm.");
    expect(markup).toContain("you&#x27;re refunded in full.");
    expect(markup).not.toContain("the server confirms");
    expect(markup).not.toContain("You won&#x27;t be charged");
  });

  it("shows the lowest room price before a room is chosen", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Premium triple", pricePerMonth: 9500, capacity: 3 },
            { id: "room-2", name: "Standard double", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain("From </span>");
    expect(markup).toContain("PKR 8,500");
    expect(markup).not.toContain("Monthly rate");
    expect(markup).not.toContain("Rates unavailable");
    expect(markup).toContain("Add dates for your total");
  });

  it("omits the From label when every room costs the same", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Twin room", pricePerMonth: 8500, capacity: 2 },
            { id: "room-2", name: "Twin room B", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain("PKR 8,500");
    expect(markup).not.toContain("From </span>");
  });

  it("says why Review booking is disabled and offers no empty Guests field", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={null}
          minStay={1}
          rooms={[
            { id: "room-1", name: "Twin room", pricePerMonth: 8500, capacity: 2 },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain('aria-describedby="booking-missing-selection"');
    expect(markup).toContain("Choose a room to continue.");
    expect(markup).toMatch(/<option[^>]*>Choose a room first<\/option>/);
  });

  it("names the next missing selection in order", () => {
    expect(getMissingSelection(false, "", "")).toBe("Choose a room to continue.");
    expect(getMissingSelection(true, "", "")).toBe("Choose a move-in date to continue.");
    expect(getMissingSelection(true, "2099-03-10", "")).toBe("Choose a move-out date to continue.");
    expect(getMissingSelection(true, "2099-03-10", "2099-04-10")).toBeNull();
  });

  it("requests exact availability only for a valid whole-month term", () => {
    expect(
      buildExactAvailabilityUrl("green view", "2099-03-10", "2099-04-10", 2),
    ).toBe(
      "/api/hostels/green%20view/availability/exact?checkIn=2099-03-10&checkOut=2099-04-10&guests=2",
    );
    expect(
      buildExactAvailabilityUrl("hostel-1", "2099-03-10", "2099-03-13", 2),
    ).toBeNull();
    expect(
      buildExactAvailabilityUrl("hostel-1", "2099-01-31", "2099-02-28", 2),
    ).not.toBeNull();
    expect(
      buildExactAvailabilityUrl("hostel-1", "2099-01-31", "2101-02-28", 2),
    ).toBeNull();
  });

  it("tells students when owner stay bounds make the listing unbookable", () => {
    const markup = renderToStaticMarkup(
      <HostelDateSelectionProvider>
        <HostelBookingCard
          hasCancellationPolicy
          hostelId="hostel-1"
          maxStay={2}
          minStay={3}
          rooms={[
            {
              id: "room-1",
              name: "Twin room",
              pricePerMonth: 25000,
              capacity: 2,
            },
          ]}
        />
      </HostelDateSelectionProvider>,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("stay requirements are invalid");
  });

  it("accepts only server-shaped room availability and does not infer a fit", () => {
    expect(
      parseExactAvailability({
        data: [
          { roomId: "room-1", capacity: 2, availableSeats: 1, fits: false },
          { roomId: "room-2", capacity: 4, availableSeats: 4, fits: true },
        ],
      }),
    ).toEqual([
      { roomId: "room-1", capacity: 2, availableSeats: 1, fits: false },
      { roomId: "room-2", capacity: 4, availableSeats: 4, fits: true },
    ]);
    expect(
      parseExactAvailability({
        data: [{ roomId: "room-1", capacity: 2, availableSeats: 2 }],
      }),
    ).toBeNull();
  });

  it("preserves server-confirmed booking and payment states as separate values", () => {
    expect(
      parseBookingOutcome({
        data: {
          id: "booking-1",
          total: 44000,
          status: "PENDING",
          paymentStatus: "PENDING",
        },
      }),
    ).toEqual({
      id: "booking-1",
      total: 44000,
      status: "PENDING",
      paymentStatus: "PENDING",
    });
    expect(
      parseBookingOutcome({
        data: {
          id: "booking-1",
          total: 44000,
          status: "CONFIRMED",
          paymentStatus: "FAILED",
        },
      }),
    ).toMatchObject({ status: "CONFIRMED", paymentStatus: "FAILED" });
    expect(
      parseBookingOutcome({
        data: { id: "booking-1", total: 44000, status: "PENDING" },
      }),
    ).toBeNull();
  });
});

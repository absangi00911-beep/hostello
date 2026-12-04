import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PriceAlertsPageContent, parseTargetPrice } from "./PriceAlertsPage";
import { isAtOrBelowTarget, parsePriceAlerts, type PriceAlert } from "./student-data";

function alert(overrides: Partial<PriceAlert> = {}): PriceAlert {
  return {
    id: "alert-1",
    targetPrice: 15_000,
    active: true,
    hostel: {
      id: "hostel-1",
      name: "Gulberg Student Stay",
      slug: "gulberg-student-stay",
      city: "Lahore",
      coverImage: null,
      pricePerMonth: 18_000,
    },
    ...overrides,
  };
}

function render(props: Partial<Parameters<typeof PriceAlertsPageContent>[0]> = {}) {
  return renderToStaticMarkup(
    <PriceAlertsPageContent
      alerts={[]}
      busyId={null}
      candidates={[]}
      error={null}
      isLoading={false}
      notice={null}
      onChange={async () => true}
      onCreate={async () => null}
      onRemove={() => {}}
      onRetry={() => {}}
      {...props}
    />,
  );
}

describe("PriceAlertsPageContent", () => {
  it("explains the empty state and points to Wishlists when nothing is saved", () => {
    const markup = render();

    expect(markup).toContain("No price alerts yet");
    expect(markup).toContain("Price alerts work on hostels you have saved.");
    expect(markup).toContain('href="/wishlists"');
  });

  it("lists alerts with their current price, target and state", () => {
    const markup = render({ alerts: [alert(), alert({ id: "alert-2", active: false })] });

    expect(markup).toContain("Gulberg Student Stay");
    expect(markup).toContain("now PKR 18,000/month");
    expect(markup).toContain("PKR 15,000");
    expect(markup).toContain("Watching");
    expect(markup).toContain("Paused");
    expect(markup).toContain(">Pause<");
    expect(markup).toContain(">Resume<");
    expect(markup).toContain('href="/hostels/gulberg-student-stay"');
  });

  it("tells the student when a hostel is already at or below the target", () => {
    const reached = render({
      alerts: [alert({ hostel: { ...alert().hostel, pricePerMonth: 14_000 } })],
    });
    const notReached = render({ alerts: [alert()] });

    expect(reached).toContain("already at or below your target");
    expect(notReached).not.toContain("already at or below your target");
  });

  it("offers only saved hostels that have no alert yet", () => {
    const markup = render({
      alerts: [alert()],
      candidates: [{ id: "hostel-2", name: "Green View", city: "Lahore", pricePerMonth: 20_000 }],
    });

    expect(markup).toContain("Add a price alert");
    expect(markup).toContain("Green View · Lahore");
    expect(markup).not.toContain("Gulberg Student Stay · Lahore");
  });

  it("shows a retry instead of the form when loading failed", () => {
    const markup = render({ error: "We couldn’t load your price alerts." });

    expect(markup).toContain("We couldn’t load your price alerts.");
    expect(markup).not.toContain("Add a price alert");
  });
});

describe("price alert helpers", () => {
  it("accepts whole rupees and rejects everything else", () => {
    expect(parseTargetPrice("15000")).toBe(15_000);
    expect(parseTargetPrice(" 15,000 ")).toBe(15_000);
    expect(parseTargetPrice("15000.5")).toBeNull();
    expect(parseTargetPrice("0")).toBeNull();
    expect(parseTargetPrice("-5")).toBeNull();
    expect(parseTargetPrice("abc")).toBeNull();
    expect(parseTargetPrice("99999999999")).toBeNull();
  });

  it("parses the API list and rejects malformed rows", () => {
    expect(parsePriceAlerts({ data: [alert()] })).toHaveLength(1);
    expect(parsePriceAlerts({ data: [{ id: "x" }] })).toBeNull();
    expect(parsePriceAlerts({})).toBeNull();
  });

  it("compares the current rent with the target", () => {
    expect(isAtOrBelowTarget(alert())).toBe(false);
    expect(isAtOrBelowTarget(alert({ targetPrice: 18_000 }))).toBe(true);
  });
});

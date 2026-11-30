import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { PendingRequestsCalloutView } from "./PendingRequestsCallout";

const ready = (count: number) =>
  ({ kind: "ready", summary: { count, soonest: null } }) as const;

describe("PendingRequestsCalloutView", () => {
  it("shows nothing while checking, or when no request is waiting", () => {
    expect(renderToStaticMarkup(<PendingRequestsCalloutView state={{ kind: "loading" }} />)).toBe("");
    expect(renderToStaticMarkup(<PendingRequestsCalloutView state={ready(0)} />)).toBe("");
  });

  it("names how many requests need a response and links to them", () => {
    const one = renderToStaticMarkup(<PendingRequestsCalloutView state={ready(1)} />);
    const many = renderToStaticMarkup(<PendingRequestsCalloutView state={ready(3)} />);

    expect(one).toContain("1 booking request needs your response");
    expect(many).toContain("3 booking requests need your response");
    expect(one).toContain('href="/owner/bookings"');
    expect(one).toContain(">Review requests<");
    expect(one).toContain('aria-labelledby="pending-requests-heading"');
  });

  it("shows the deadline, and marks an urgent or ended one without relying on colour alone", () => {
    const open = renderToStaticMarkup(
      <PendingRequestsCalloutView
        state={{ kind: "ready", summary: { count: 2, soonest: { kind: "open", label: "Respond within 3h 0m", urgent: true } } }}
      />,
    );
    const ended = renderToStaticMarkup(
      <PendingRequestsCalloutView
        state={{ kind: "ready", summary: { count: 1, soonest: { kind: "expired" } } }}
      />,
    );
    const relaxed = renderToStaticMarkup(
      <PendingRequestsCalloutView
        state={{ kind: "ready", summary: { count: 1, soonest: { kind: "open", label: "Respond within 20h 0m", urgent: false } } }}
      />,
    );

    expect(open).toContain("Respond within 3h 0m");
    expect(open).toContain("border-danger");
    expect(ended).toContain("At least one response window has ended.");
    expect(relaxed).toContain("Respond within 20h 0m");
    expect(relaxed).not.toContain("border-danger");
  });

  it("never goes silent when the check failed", () => {
    const markup = renderToStaticMarkup(<PendingRequestsCalloutView state={{ kind: "error" }} />);

    expect(markup).toContain('role="status"');
    expect(markup).toContain("couldn&#x27;t check for booking requests");
    expect(markup).toContain('href="/owner/bookings"');
  });
});

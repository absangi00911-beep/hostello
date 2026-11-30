import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
import {
  AdminOverviewContent,
  type AdminOverviewContentProps,
} from "./AdminOverviewPage";

const base: AdminOverviewContentProps = {
  isLoading: false,
  loadError: null,
  stats: {
    totalListings: 30,
    pendingApproval: 4,
    flaggedCount: 1,
    newlyPublished: 3,
    newlyPublishedWindowDays: 7,
    flaggedThreshold: 50,
  },
  onRetry: vi.fn(),
};

const render = (overrides: Partial<AdminOverviewContentProps> = {}) =>
  renderToStaticMarkup(<AdminOverviewContent {...base} {...overrides} />);

describe("AdminOverviewContent", () => {
  it("shows the listing stats with what they mean", () => {
    const markup = render();
    expect(markup).toContain("Total listings");
    expect(markup).toContain(">30<");
    expect(markup).toContain("Pending review");
    expect(markup).toContain("completeness under 50%");
    expect(markup).toContain("Last 7 days");
  });

  it("does not duplicate the workspace navigation as an overview card directory", () => {
    const markup = render();
    expect(markup).not.toContain('aria-label="Admin sections"');
    expect(markup).not.toContain('href="/admin#listing-statistics"');
  });

  it("shows loading and error states", () => {
    expect(render({ isLoading: true, stats: null })).toContain("Loading overview...");
    const error = render({ stats: null, loadError: "Forbidden" });
    expect(error).toContain("Forbidden");
    expect(error).toContain("Try again");
  });

  it("links only the counts whose destination lists exactly those items", () => {
    const markup = render();
    const linked = [...markup.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => [m[2], m[1]]);

    // Pending review and Incomplete (a subset of pending) open the pending-review list.
    expect(linked).toEqual([
      ["Pending review", "/admin/listings"],
      ["Incomplete", "/admin/listings"],
    ]);
    // These would open a list that does not match the number, so they stay plain.
    expect(markup).not.toMatch(/<a[^>]*>Total listings<\/a>/);
    expect(markup).not.toMatch(/<a[^>]*>Newly live<\/a>/);
  });

  it("makes the whole card the click target while keeping a real link for keyboards", () => {
    const markup = render();

    expect(markup).toContain("after:absolute after:inset-0");
    expect(markup).toContain("focus-within:outline-2");
  });

  it("shows no links while loading or after an error", () => {
    expect(render({ isLoading: true, stats: null })).not.toContain("<a ");
    expect(render({ stats: null, loadError: "Forbidden" })).not.toContain('href="/admin/listings"');
  });
});

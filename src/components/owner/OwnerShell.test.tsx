import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/owner" as string | null }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { OwnerShell, resolveActiveHref } from "./OwnerShell";
import { OWNER_WORKSPACE_NAVIGATION } from "./ownerNavigation";

const user = { name: "Sana Owner", email: "sana@example.com", role: "OWNER" as const };

function render(pathname: string | null) {
  nav.pathname = pathname;
  return renderToStaticMarkup(
    <OwnerShell user={user}>
      <main id="main-content">Page</main>
    </OwnerShell>,
  );
}

describe("resolveActiveHref", () => {
  it.each([
    ["/owner", "/owner"],
    ["/owner/bookings", "/owner/bookings"],
    ["/owner/earnings", "/owner/earnings"],
    ["/owner/subscription", "/owner/subscription"],
  ])("maps %s to its own destination", (pathname, expected) => {
    expect(resolveActiveHref(pathname)).toBe(expected);
  });

  it("keeps listing screens under the dashboard", () => {
    expect(resolveActiveHref("/owner/listings/new")).toBe("/owner");
    expect(resolveActiveHref("/owner/listings/abc/edit")).toBe("/owner");
    expect(resolveActiveHref("/owner/listings/abc/blocked-dates")).toBe("/owner");
  });

  it("does not confuse a longer path that merely starts the same way", () => {
    expect(resolveActiveHref("/owner-help")).toBeNull();
  });

  it("lights nothing for pages outside the owner area", () => {
    expect(resolveActiveHref("/notifications")).toBeNull();
  });

  it("falls back to the dashboard when the path is unknown", () => {
    expect(resolveActiveHref(null)).toBe("/owner");
  });
});

describe("OwnerShell", () => {
  it("lists every workspace destination in the sidebar", () => {
    const markup = render("/owner");
    const sidebar = markup.match(
      /<nav aria-label="Workspace navigation"[\s\S]*?<\/nav>/,
    )?.[0];

    expect(sidebar).toBeDefined();
    for (const item of OWNER_WORKSPACE_NAVIGATION) {
      expect(sidebar).toContain(`href="${item.href}"`);
      expect(sidebar).toContain(item.label);
    }
  });

  it("marks exactly one sidebar destination as the current page", () => {
    const markup = render("/owner/analytics");
    const sidebar = markup.match(
      /<nav aria-label="Workspace navigation"[\s\S]*?<\/nav>/,
    )?.[0] ?? "";

    expect(sidebar.match(/aria-current="page"/g)).toHaveLength(1);
    expect(sidebar).toMatch(/aria-current="page"[^>]*href="\/owner\/analytics"/);
  });

  it("keeps the dashboard lit on listing screens", () => {
    const sidebar = render("/owner/listings/new").match(
      /<nav aria-label="Workspace navigation"[\s\S]*?<\/nav>/,
    )?.[0] ?? "";

    expect(sidebar).toMatch(/aria-current="page"[^>]*href="\/owner"/);
  });

  it("lights nothing and names the page on /notifications", () => {
    const markup = render("/notifications");

    expect(markup).not.toContain('aria-current="page"');
    expect(markup).toContain("Notifications");
  });

  it("gives phones a bottom bar with the daily screens and a More menu", () => {
    const markup = render("/owner/bookings");
    const bar = markup.match(/<nav aria-label="Owner navigation"[\s\S]*?<\/nav>/)?.[0] ?? "";

    expect(bar).toContain("data-shell-bottom-bar");
    expect(bar).toContain("md:hidden");
    for (const href of ["/owner", "/owner/bookings", "/owner/analytics", "/owner/earnings"]) {
      expect(bar).toContain(`href="${href}"`);
    }
    // Reviews and Subscription live under More, not in the bar itself.
    expect(bar).not.toContain('href="/owner/reviews"');
    expect(bar).not.toContain('href="/owner/subscription"');
    expect(bar).toContain("More");
    expect(bar.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it("offers Add listing on every size and the account menu in the top bar", () => {
    const markup = render("/owner");

    expect(markup).toContain('href="/owner/listings/new"');
    expect(markup).toContain("Account menu for Sana Owner");
  });

  it("renders no pending badge until the count is known", () => {
    expect(render("/owner")).not.toContain("pending-count");
  });
});

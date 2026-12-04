import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));

import { AdminShell } from "./AdminShell";
import { ADMIN_NAV_GROUPS, ADMIN_TAB_HREFS } from "./adminNavMeta";
import { ADMIN_WORKSPACE_NAVIGATION } from "./adminNavigation";
import { navBadgeCounts, parseAdminSummary } from "./adminSummary";

const user = { name: "Admin", email: "a@example.test", avatar: null, role: "ADMIN" as const };
const render = (activeHref = "/admin/listings") =>
  renderToStaticMarkup(
    <AdminShell activeHref={activeHref} user={user}>
      <p>content</p>
    </AdminShell>,
  );

describe("AdminShell", () => {
  it("offers sidebar/rail and phone tab navigation, marking the current page", () => {
    const markup = render();
    expect(markup).toContain('aria-label="Workspace navigation"');
    expect(markup).toContain('aria-label="Workspace tabs"');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain("content");
  });

  it("links every admin destination from the sidebar", () => {
    const markup = render();
    for (const item of ADMIN_WORKSPACE_NAVIGATION) {
      expect(markup).toContain(`href="${item.href}"`);
    }
  });

  it("groups exactly the same destinations the flat navigation lists", () => {
    const grouped = ADMIN_NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href));
    expect(new Set(grouped)).toEqual(new Set(ADMIN_WORKSPACE_NAVIGATION.map((item) => item.href)));
    for (const href of ADMIN_TAB_HREFS) expect(grouped).toContain(href);
  });
});

describe("admin summary", () => {
  const data = {
    pendingListings: 3,
    pendingVerifications: 2,
    reportedRoommatePosts: 1,
    payoutsAwaitingApproval: 4,
    payoutsAwaitingTransfer: 1,
    openPaymentEvents: 5,
    uncertainRefunds: 0,
    blockedDeletions: 2,
    deadPaymentEmails: 1,
  };

  it("rejects malformed payloads", () => {
    expect(parseAdminSummary(null)).toBeNull();
    expect(parseAdminSummary({ data: { ...data, pendingListings: -1 } })).toBeNull();
    expect(parseAdminSummary({ data: { ...data, openPaymentEvents: "5" } })).toBeNull();
  });

  it("maps counts to the page that lists exactly those items", () => {
    const counts = navBadgeCounts(parseAdminSummary({ data }));
    expect(counts["/admin/listings"]).toBe(3);
    expect(counts["/admin/payouts"]).toBe(5);
    expect(counts["/admin/payment-events"]).toBe(5);
    expect(counts["/admin/follow-ups"]).toBe(3);
    expect(navBadgeCounts(null)).toEqual({});
  });
});

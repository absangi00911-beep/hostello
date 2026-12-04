import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminFollowUpsContent } from "./AdminFollowUpsPage";
import { deletionBlockInfo, parseAdminFollowUps, type AdminFollowUps } from "./adminFollowUps";

const NOW = new Date("2026-12-10T00:00:00Z").getTime();
const data: AdminFollowUps = {
  blockedDeletions: {
    total: 2,
    items: [
      { id: "j1", name: "Sana", role: "OWNER", reason: "unpaid_payout", attempts: 3, requestedAt: "2026-12-07T00:00:00Z" },
      { id: "j2", name: null, role: null, reason: "mystery", attempts: 1, requestedAt: "2026-12-09T00:00:00Z" },
    ],
  },
  deadEmails: {
    total: 1,
    items: [
      { id: "e1", template: "BOOKING_REQUEST_EMAIL_TO_OWNER", hostelName: "Green Hostel", attempts: 8, errorCode: "RETRY_LIMIT", failedAt: "2026-12-08T00:00:00Z" },
    ],
  },
  latePayments: [
    { id: "l1", reason: "CANCELLED_WHILE_UNPAID", outcome: "REFUND_REQUIRED", amount: 12000, currency: "PKR", hostelName: "Blue Hostel", recordedAt: "2026-12-05T00:00:00Z" },
  ],
};
const render = (o: Partial<Parameters<typeof AdminFollowUpsContent>[0]> = {}) =>
  renderToStaticMarkup(
    <AdminFollowUpsContent data={data} isLoading={false} loadError={null} now={NOW} onRetry={() => undefined} {...o} />,
  );

describe("AdminFollowUpsContent", () => {
  it("explains what blocks a deletion and links to the page that clears it", () => {
    const markup = render();
    expect(markup).toContain("Sana");
    expect(markup).toContain("payout that is not settled");
    expect(markup).toContain('href="/admin/payouts"');
    expect(markup).toContain("Asked 3 days ago");
    expect(markup).toContain("Unknown account");
  });

  it("shows failed emails without any address, and late payments with a refunds link", () => {
    const markup = render();
    expect(markup).toContain("Booking request email to the owner");
    expect(markup).toContain("Green Hostel");
    expect(markup).not.toContain("@");
    expect(markup).toContain("refund required");
    expect(markup).toContain('href="/admin/refunds"');
  });

  it("shows empty, loading and error states", () => {
    const empty: AdminFollowUps = {
      blockedDeletions: { total: 0, items: [] },
      deadEmails: { total: 0, items: [] },
      latePayments: [],
    };
    const markup = render({ data: empty });
    expect(markup).toContain("No deletions are blocked.");
    expect(markup).toContain("Every payment email was delivered.");
    expect(markup).toContain("No late payments in the last 30 days.");
    expect(render({ isLoading: true, data: null })).toContain("Loading follow-ups...");
    expect(render({ loadError: "Forbidden", data: null })).toContain("Try again");
  });
});

describe("follow-up helpers", () => {
  it("maps every deletion block reason, with a safe default", () => {
    expect(deletionBlockInfo("refund_reconciliation").href).toBe("/admin/refunds");
    expect(deletionBlockInfo("active_bookings").href).toBe("/admin/bookings");
    expect(deletionBlockInfo("pending_subscription").href).toBeNull();
    expect(deletionBlockInfo(null).label).toContain("could not finish");
  });
  it("rejects malformed payloads", () => {
    expect(parseAdminFollowUps({ data: { blockedDeletions: {} } })).toBeNull();
    expect(parseAdminFollowUps({ data })?.blockedDeletions.items).toHaveLength(2);
    expect(parseAdminFollowUps({ data: { ...data, latePayments: [{ id: 1 }] } })).toBeNull();
  });
});

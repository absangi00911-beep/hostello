import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminUserDetailContent, type AdminUserDetailContentProps } from "./AdminUserDetailPage";
import { parseAdminUserDetail, toListUser, type AdminUserDetail } from "./adminUserDetail";

const owner: AdminUserDetail = {
  id: "u1", name: "Sana Owner", email: "sana@example.test", role: "OWNER", city: "Lahore",
  emailVerified: true, studentVerified: false, verificationStatus: "NONE",
  createdAt: "2026-10-01T00:00:00.000Z", deletionRequested: true, suspended: true,
  suspendedReason: "Fake photos", suspendedAt: "2026-12-01T00:00:00.000Z", suspendedByName: "Admin Ali",
  deletionJob: { status: "BLOCKED", reason: "unpaid_payout", requestedAt: "2026-12-02T00:00:00.000Z" },
  counts: { bookings: 0, hostels: 2, reviews: 1 },
  bookings: [],
  hostels: [
    { id: "h1", name: "Green Hostel", status: "ACTIVE", featured: true, city: "Lahore" },
    { id: "h2", name: "Blue Hostel", status: "SUSPENDED", featured: false, city: "Lahore" },
  ],
  history: [
    { id: "e1", action: "user.suspend", actorName: "Admin Ali", detail: "Fake photos", createdAt: "2026-12-01T00:00:00.000Z" },
    { id: "e2", action: "user.revoke_sessions", actorName: null, detail: null, createdAt: "2026-11-30T00:00:00.000Z" },
  ],
};
const student: AdminUserDetail = {
  ...owner, id: "u2", name: "Ayesha", role: "STUDENT", suspended: false, suspendedReason: null,
  suspendedAt: null, suspendedByName: null, deletionRequested: false, deletionJob: null, verificationStatus: "PENDING",
  counts: { bookings: 1, hostels: 0, reviews: 0 }, hostels: [],
  bookings: [{ id: "b1", status: "CONFIRMED", paymentStatus: "PAID", checkIn: "2026-12-10T00:00:00.000Z", checkOut: "2026-12-20T00:00:00.000Z", total: 15000, hostelName: "Green Hostel" }],
  history: [],
};

const base: AdminUserDetailContentProps = {
  user: owner, isLoading: false, loadError: null, onRetry: vi.fn(),
  onRevoke: vi.fn(async () => null), onSuspension: vi.fn(async () => null),
};
const render = (o: Partial<AdminUserDetailContentProps> = {}) =>
  renderToStaticMarkup(<AdminUserDetailContent {...base} {...o} />);

describe("AdminUserDetailContent", () => {
  it("explains a suspension: who, when and why, plus a Restore control", () => {
    const markup = render();
    expect(markup).toContain("Suspended on");
    expect(markup).toContain("by Admin Ali");
    expect(markup).toContain("Reason: Fake photos");
    expect(markup).toContain("Restore Sana Owner");
  });

  it("explains a blocked deletion and points at what blocks it", () => {
    expect(render()).toContain("payout that is not settled");
  });

  it("shows an owner's listings with status and featured badges", () => {
    const markup = render();
    expect(markup).toContain("Green Hostel");
    expect(markup).toContain("Featured");
    expect(markup).toContain("Suspended");
    expect(markup).not.toContain("Recent bookings");
  });

  it("shows a student's bookings and verification state, and the history empty state", () => {
    const markup = render({ user: student });
    expect(markup).toContain("Recent bookings (1)");
    expect(markup).toContain("Waiting for review");
    expect(markup).toContain("No admin actions yet.");
    expect(markup).toContain("Suspend Ayesha");
    expect(markup).not.toContain("Listings (");
  });

  it("labels admin history and deleted admins", () => {
    const markup = render();
    expect(markup).toContain("Suspended an account");
    expect(markup).toContain("A former admin");
  });

  it("always offers the way back, in every state", () => {
    for (const markup of [render(), render({ isLoading: true, user: null }), render({ loadError: "Gone", user: null })]) {
      expect(markup).toContain('href="/admin/users"');
    }
    expect(render({ loadError: "Gone", user: null })).toContain("Try again");
  });

  it("never shows controls for an admin account", () => {
    const markup = render({ user: { ...student, role: "ADMIN" } });
    expect(markup).not.toContain("Suspend Ayesha");
    expect(markup).toContain("cannot be suspended or signed out");
  });
});

describe("user detail data", () => {
  it("maps to the list shape so the same controls work", () => {
    expect(toListUser(owner)).toMatchObject({ id: "u1", suspended: true, hostelCount: 2, bookingCount: 0 });
  });
  it("rejects malformed payloads and accepts a valid one", () => {
    expect(parseAdminUserDetail({ data: { ...owner, role: "ROOT" } })).toBeNull();
    expect(parseAdminUserDetail({ data: { ...owner, counts: {} } })).toBeNull();
    expect(parseAdminUserDetail({ data: { ...owner, bookings: [{ id: 1 }] } })).toBeNull();
    expect(parseAdminUserDetail({ data: owner })?.deletionJob?.reason).toBe("unpaid_payout");
  });
});

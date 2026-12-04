import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminUsersContent, type AdminUsersContentProps } from "./AdminUsersPage";
import { parseAdminUsersPage, type AdminUser } from "./adminUsers";

const student: AdminUser = {
  id: "u1", name: "Ayesha Khan", email: "ayesha@example.test", role: "STUDENT", city: "Lahore",
  emailVerified: false, studentVerified: true, deletionRequested: false, suspended: false, suspendedReason: null,
  createdAt: "2026-11-01T00:00:00.000Z", bookingCount: 2, hostelCount: 0,
};
const admin: AdminUser = { ...student, id: "a1", name: "Boss", email: "boss@example.test", role: "ADMIN" };

const base: AdminUsersContentProps = {
  role: "ALL", searchInput: "", users: [student, admin], total: 2, hasMore: false,
  isLoading: false, isLoadingMore: false, loadError: null, moreError: null,
  onRoleChange: vi.fn(), onSearchInputChange: vi.fn(), onSearch: vi.fn(), onRetry: vi.fn(),
  onLoadMore: vi.fn(), onRevoke: vi.fn(async () => null), onSuspension: vi.fn(async () => null),
};
const render = (o: Partial<AdminUsersContentProps> = {}) =>
  renderToStaticMarkup(<AdminUsersContent {...base} {...o} />);

describe("AdminUsersContent", () => {
  it("lists accounts with their flags and activity", () => {
    const markup = render();
    expect(markup).toContain("Ayesha Khan");
    expect(markup).toContain("Email unverified");
    expect(markup).toContain("Student verified");
    expect(markup).toContain("2 bookings");
  });

  it("offers sign-out for students but never for admins", () => {
    const markup = render();
    expect(markup).toContain("Sign Ayesha Khan out everywhere");
    expect(markup).not.toContain("Sign Boss out everywhere");
    expect(markup).toContain("Not available for admins");
  });

  it("offers suspend for students, restore for suspended accounts, and neither for admins", () => {
    const suspended: AdminUser = { ...student, id: "u2", name: "Zara", suspended: true, suspendedReason: "Fake listings" };
    const markup = render({ users: [student, suspended, admin] });
    expect(markup).toContain("Suspend Ayesha Khan");
    expect(markup).toContain("Restore Zara");
    expect(markup).toContain("Fake listings");
    expect(markup).not.toContain("Suspend Boss");
    expect(markup).not.toContain("Restore Boss");
    expect(markup).toContain("Suspended");
  });

  it("shows loading, error and empty states", () => {
    expect(render({ isLoading: true, users: [] })).toContain("Loading users...");
    const error = render({ loadError: "Forbidden", users: [] });
    expect(error).toContain("Forbidden");
    expect(error).toContain("Try again");
    expect(render({ users: [], total: 0 })).toContain("No users match.");
  });
});

describe("parseAdminUsersPage", () => {
  it("rejects rows with an unknown role", () => {
    expect(parseAdminUsersPage({ data: [{ ...student, role: "ROOT" }], total: 1, page: 1, hasMore: false })).toBeNull();
  });
  it("accepts a valid page", () => {
    expect(parseAdminUsersPage({ data: [student], total: 1, page: 1, hasMore: false })?.data).toHaveLength(1);
  });
});

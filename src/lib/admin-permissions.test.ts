import { describe, expect, it } from "vitest";
import {
  ADMIN_PAGE_PERMISSIONS,
  ADMIN_PERMISSIONS,
  ADMIN_ROLES,
  adminCan,
  allowedAdminHrefs,
  isAdminRole,
  type AdminPermission,
} from "./admin-permissions";

describe("admin permission tiers", () => {
  it("gives a Super admin every permission", () => {
    for (const permission of ADMIN_PERMISSIONS) expect(adminCan("SUPER_ADMIN", permission)).toBe(true);
  });

  it("keeps Moderators out of money, accounts, the audit log and admin management", () => {
    const denied: AdminPermission[] = [
      "bookings.view", "payouts.manage", "refunds.manage", "payment_events.manage",
      "followups.view", "users.manage", "audit.view", "admins.manage",
    ];
    for (const permission of denied) expect(adminCan("MODERATOR", permission), permission).toBe(false);
    for (const permission of ["listings.moderate", "verifications.review", "roommates.moderate", "reviews.moderate", "search.manage"] as const) {
      expect(adminCan("MODERATOR", permission), permission).toBe(true);
    }
  });

  it("keeps Finance out of moderation, student documents, accounts and admin management", () => {
    const denied: AdminPermission[] = [
      "listings.moderate", "verifications.review", "roommates.moderate", "reviews.moderate",
      "search.manage", "users.manage", "audit.view", "admins.manage",
    ];
    for (const permission of denied) expect(adminCan("FINANCE", permission), permission).toBe(false);
    for (const permission of ["bookings.view", "payouts.manage", "refunds.manage", "payment_events.manage", "followups.view"] as const) {
      expect(adminCan("FINANCE", permission), permission).toBe(true);
    }
  });

  it("lets every tier open the overview", () => {
    for (const role of ADMIN_ROLES) expect(adminCan(role, "overview.view")).toBe(true);
  });

  it("grants nothing to a missing or unknown tier", () => {
    for (const role of [null, undefined, "", "ADMIN", "root", "super_admin"]) {
      for (const permission of ADMIN_PERMISSIONS) expect(adminCan(role, permission)).toBe(false);
      expect(allowedAdminHrefs(role)).toEqual([]);
    }
    expect(isAdminRole("FINANCE")).toBe(true);
    expect(isAdminRole("finance")).toBe(false);
  });

  it("maps every screen to a real permission, and only Super admins reach the sensitive ones", () => {
    for (const permission of Object.values(ADMIN_PAGE_PERMISSIONS)) {
      expect(ADMIN_PERMISSIONS).toContain(permission);
    }
    expect(allowedAdminHrefs("SUPER_ADMIN")).toHaveLength(Object.keys(ADMIN_PAGE_PERMISSIONS).length);
    for (const role of ["MODERATOR", "FINANCE"] as const) {
      const hrefs = allowedAdminHrefs(role);
      for (const secret of ["/admin/users", "/admin/audit-log", "/admin/admins"]) {
        expect(hrefs, `${role} ${secret}`).not.toContain(secret);
      }
    }
  });
});

import { describe, expect, it } from "vitest";
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions";
import { readSourceFiles } from "./source-files";

/**
 * Every admin endpoint must check the admin's tier, with the permission its area calls for.
 * A new route that forgets the check would otherwise be open to every admin. If this fails
 * for a new route, add `denyUnlessAdminCan(session, "<permission>")` after its ADMIN check.
 */
const AREA_PERMISSION: [string, string][] = [
  ["/api/admin/admins/", "admins.manage"],
  ["/api/admin/audit-log/", "audit.view"],
  ["/api/admin/bookings/", "refunds.manage"],
  ["/api/admin/follow-ups/", "followups.view"],
  ["/api/admin/hostels/", "listings.moderate"],
  ["/api/admin/listings/", "listings.moderate"],
  ["/api/admin/payment-events/", "payment_events.manage"],
  ["/api/admin/payouts/", "payouts.manage"],
  ["/api/admin/reviews/", "reviews.moderate"],
  ["/api/admin/roommate-reports/", "roommates.moderate"],
  ["/api/admin/search/", "search.manage"],
  ["/api/admin/summary/", "overview.view"],
  ["/api/admin/users/", "users.manage"],
  ["/api/admin/verifications/", "verifications.review"],
];

/** Admin branches that live outside /api/admin. */
const OUTSIDE: [string, string[]][] = [
  ["/api/bookings/route.ts", ["bookings.view"]],
  ["/api/bookings/[id]/route.ts", ["bookings.view", "refunds.manage"]],
  ["/api/reviews/route.ts", ["reviews.moderate"]],
  ["/api/reviews/[id]/route.ts", ["reviews.moderate"]],
  ["/api/hostels/[param]/route.ts", ["listings.moderate"]],
  ["/api/health/crons/route.ts", ["overview.view"]],
  ["/api/health/payments/route.ts", ["payment_events.manage"]],
];

const routes = readSourceFiles([".ts"]).filter(({ file }) => /\/route\.ts$/.test(file));
const permissionsUsed = (text: string) =>
  [...text.matchAll(/denyUnlessAdminCan\(\s*session\s*,\s*"([a-z_.]+)"\s*\)/g)].map((m) => m[1]);

describe("admin endpoints check the admin's tier", () => {
  it("covers every route under /api/admin with the permission for its area", () => {
    const admin = routes.filter(({ file }) => file.includes("/api/admin/"));
    expect(admin.length).toBeGreaterThan(20);
    const problems: string[] = [];
    for (const { file, text } of admin) {
      const area = AREA_PERMISSION.find(([prefix]) => file.includes(prefix));
      if (!area) {
        problems.push(`${file}: no permission mapped for this area`);
        continue;
      }
      const used = permissionsUsed(text);
      const checks = (text.match(/session\??\.user\.role !== "ADMIN"/g) ?? []).length;
      if (used.length === 0) problems.push(`${file}: missing denyUnlessAdminCan`);
      if (used.length < checks) problems.push(`${file}: ${checks} admin check(s) but ${used.length} tier check(s)`);
      for (const permission of used) {
        if (permission !== area[1]) problems.push(`${file}: uses ${permission}, expected ${area[1]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("covers the admin branches outside /api/admin", () => {
    const problems: string[] = [];
    for (const [suffix, expected] of OUTSIDE) {
      const route = routes.find(({ file }) => file.endsWith(suffix));
      if (!route) {
        problems.push(`${suffix}: route not found`);
        continue;
      }
      const used = permissionsUsed(route.text);
      for (const permission of expected) {
        if (!used.includes(permission)) problems.push(`${suffix}: missing ${permission}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("only ever references permissions that exist", () => {
    const unknown = routes.flatMap(({ file, text }) =>
      permissionsUsed(text)
        .filter((permission) => !(ADMIN_PERMISSIONS as readonly string[]).includes(permission))
        .map((permission) => `${file}: ${permission}`),
    );
    expect(unknown).toEqual([]);
  });
});

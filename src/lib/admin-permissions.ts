/**
 * Admin permission tiers. Pure data and pure functions: nothing here reads the
 * database or the session, so the whole matrix can be tested and reviewed in one place.
 *
 * Every admin account has the ADMIN role plus exactly one tier (`users.adminRole`).
 * An ADMIN with no tier has no permissions at all: access is never granted by omission.
 */

export const ADMIN_ROLES = ["MODERATOR", "FINANCE", "SUPER_ADMIN"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_PERMISSIONS = [
  "overview.view",
  "listings.moderate",
  "verifications.review",
  "roommates.moderate",
  "reviews.moderate",
  "search.manage",
  "bookings.view",
  "payouts.manage",
  "refunds.manage",
  "payment_events.manage",
  "followups.view",
  "users.manage",
  "audit.view",
  "admins.manage",
] as const;
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

/**
 * Who can do what.
 *
 * Moderator: content and trust. Student verification sits here because a verification
 * cannot be decided without opening the student's document.
 * Finance: money and the bookings behind it.
 * Super admin: everything, and the only tier that sees account emails, suspends
 * accounts, reads the audit log or changes other admins' tiers.
 */
const GRANTS: Record<AdminRole, readonly AdminPermission[]> = {
  MODERATOR: [
    "overview.view",
    "listings.moderate",
    "verifications.review",
    "roommates.moderate",
    "reviews.moderate",
    "search.manage",
  ],
  FINANCE: [
    "overview.view",
    "bookings.view",
    "payouts.manage",
    "refunds.manage",
    "payment_events.manage",
    "followups.view",
  ],
  SUPER_ADMIN: ADMIN_PERMISSIONS,
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (ADMIN_ROLES as readonly string[]).includes(value);
}

/** False for a missing or unknown tier, so a half-configured admin gets nothing. */
export function adminCan(
  role: AdminRole | string | null | undefined,
  permission: AdminPermission,
): boolean {
  return isAdminRole(role) && GRANTS[role].includes(permission);
}

/** The permission needed to open each admin screen; drives navigation and page guards. */
export const ADMIN_PAGE_PERMISSIONS: Readonly<Record<string, AdminPermission>> = {
  "/admin": "overview.view",
  "/admin/users": "users.manage",
  "/admin/listings": "listings.moderate",
  "/admin/verifications": "verifications.review",
  "/admin/roommate-reports": "roommates.moderate",
  "/admin/reviews": "reviews.moderate",
  "/admin/bookings": "bookings.view",
  "/admin/follow-ups": "followups.view",
  "/admin/payouts": "payouts.manage",
  "/admin/refunds": "refunds.manage",
  "/admin/payment-events": "payment_events.manage",
  "/admin/search-sync": "search.manage",
  "/admin/audit-log": "audit.view",
  "/admin/admins": "admins.manage",
};

export function allowedAdminHrefs(role: AdminRole | string | null | undefined): string[] {
  return Object.entries(ADMIN_PAGE_PERMISSIONS)
    .filter(([, permission]) => adminCan(role, permission))
    .map(([href]) => href);
}

export const ADMIN_ROLE_LABEL: Record<AdminRole, string> = {
  MODERATOR: "Moderator",
  FINANCE: "Finance",
  SUPER_ADMIN: "Super admin",
};

export const ADMIN_ROLE_SUMMARY: Record<AdminRole, string> = {
  MODERATOR: "Listings, student verification, roommate reports, reviews and the search index.",
  FINANCE: "Payouts, refunds, payment events, bookings and follow-ups.",
  SUPER_ADMIN: "Everything, including users, the audit log and other admins' tiers.",
};

import { readAdminError } from "./adminListings";

export const ADMIN_AUDIT_TABS = [
  { value: "ALL", label: "Everything" },
  { value: "users", label: "Users" },
  { value: "verifications", label: "Verification" },
  { value: "listings", label: "Listings" },
  { value: "roommates", label: "Roommate posts" },
  { value: "reviews", label: "Reviews" },
  { value: "admins", label: "Admin team" },
  { value: "search", label: "Search index" },
] as const;
export type AdminAuditFilter = (typeof ADMIN_AUDIT_TABS)[number]["value"];

export interface AdminAuditEntry {
  id: string;
  action: string;
  actorName: string | null;
  targetType: string;
  targetId: string | null;
  detail: string | null;
  createdAt: string;
}

export interface AdminAuditPage {
  data: AdminAuditEntry[];
  total: number;
  page: number;
  hasMore: boolean;
}

const ACTION_LABEL: Record<string, string> = {
  "user.suspend": "Suspended an account",
  "user.restore": "Restored an account",
  "user.revoke_sessions": "Signed an account out everywhere",
  "verification.approve": "Approved a student verification",
  "verification.reject": "Rejected a student verification",
  "listing.verify": "Approved a listing",
  "listing.suspend": "Suspended a listing",
  "listing.activate": "Reactivated a listing",
  "listing.feature": "Featured a listing",
  "listing.unfeature": "Removed a listing from featured",
  "roommate_post.delete": "Removed a reported roommate post",
  "review.delete": "Removed a review",
  "admin.role_change": "Changed an admin's tier",
  "search.sync_all": "Re-synced the whole search index",
  "search.sync_single": "Re-synced one listing in search",
  "search.remove": "Removed a listing from search",
};

export function adminAuditActionLabel(action: string): string {
  return ACTION_LABEL[action] ?? action;
}

export function parseAdminAuditPage(payload: unknown): AdminAuditPage | null {
  if (typeof payload !== "object" || payload === null) return null;
  const p = payload as Record<string, unknown>;
  if (
    !Array.isArray(p.data) ||
    typeof p.total !== "number" ||
    typeof p.page !== "number" ||
    typeof p.hasMore !== "boolean"
  ) {
    return null;
  }
  const data: AdminAuditEntry[] = [];
  for (const raw of p.data) {
    if (typeof raw !== "object" || raw === null) return null;
    const e = raw as Record<string, unknown>;
    if (
      typeof e.id !== "string" ||
      typeof e.action !== "string" ||
      typeof e.targetType !== "string" ||
      typeof e.createdAt !== "string"
    ) {
      return null;
    }
    data.push({
      id: e.id,
      action: e.action,
      actorName: typeof e.actorName === "string" ? e.actorName : null,
      targetType: e.targetType,
      targetId: typeof e.targetId === "string" ? e.targetId : null,
      detail: typeof e.detail === "string" ? e.detail : null,
      createdAt: e.createdAt,
    });
  }
  return { data, total: p.total, page: p.page, hasMore: p.hasMore };
}

export async function fetchAdminAudit(
  group: AdminAuditFilter,
  page: number,
  signal?: AbortSignal,
): Promise<AdminAuditPage> {
  const params = new URLSearchParams({ page: String(page), limit: "30" });
  if (group !== "ALL") params.set("group", group);
  const response = await fetch(`/api/admin/audit-log?${params.toString()}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load the audit log."));
  const parsed = parseAdminAuditPage(payload);
  if (!parsed) throw new Error("Could not load the audit log.");
  return parsed;
}

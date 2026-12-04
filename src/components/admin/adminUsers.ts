import { readAdminError } from "./adminListings";

export const ADMIN_USER_ROLE_TABS = [
  { value: "ALL", label: "Everyone" },
  { value: "STUDENT", label: "Students" },
  { value: "OWNER", label: "Owners" },
  { value: "ADMIN", label: "Admins" },
] as const;
export type AdminUserRoleFilter = (typeof ADMIN_USER_ROLE_TABS)[number]["value"];

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "OWNER" | "ADMIN";
  city: string | null;
  emailVerified: boolean;
  studentVerified: boolean;
  deletionRequested: boolean;
  suspended: boolean;
  suspendedReason: string | null;
  createdAt: string;
  bookingCount: number;
  hostelCount: number;
}

export interface AdminUsersPage {
  data: AdminUser[];
  total: number;
  page: number;
  hasMore: boolean;
}

const ROLES = ["STUDENT", "OWNER", "ADMIN"];

function parseUser(value: unknown): AdminUser | null {
  if (typeof value !== "object" || value === null) return null;
  const u = value as Record<string, unknown>;
  if (
    typeof u.id !== "string" ||
    typeof u.name !== "string" ||
    typeof u.email !== "string" ||
    typeof u.role !== "string" ||
    !ROLES.includes(u.role) ||
    typeof u.emailVerified !== "boolean" ||
    typeof u.studentVerified !== "boolean" ||
    typeof u.deletionRequested !== "boolean" ||
    typeof u.suspended !== "boolean" ||
    typeof u.createdAt !== "string" ||
    typeof u.bookingCount !== "number" ||
    typeof u.hostelCount !== "number"
  ) {
    return null;
  }
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as AdminUser["role"],
    city: typeof u.city === "string" ? u.city : null,
    emailVerified: u.emailVerified,
    studentVerified: u.studentVerified,
    deletionRequested: u.deletionRequested,
    suspended: u.suspended,
    suspendedReason: typeof u.suspendedReason === "string" ? u.suspendedReason : null,
    createdAt: u.createdAt,
    bookingCount: u.bookingCount,
    hostelCount: u.hostelCount,
  };
}

export function parseAdminUsersPage(payload: unknown): AdminUsersPage | null {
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
  const data: AdminUser[] = [];
  for (const entry of p.data) {
    const user = parseUser(entry);
    if (!user) return null;
    data.push(user);
  }
  return { data, total: p.total, page: p.page, hasMore: p.hasMore };
}

export async function fetchAdminUsers(
  role: AdminUserRoleFilter,
  search: string,
  page: number,
  signal?: AbortSignal,
): Promise<AdminUsersPage> {
  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (role !== "ALL") params.set("role", role);
  if (search) params.set("search", search);
  const response = await fetch(`/api/admin/users?${params.toString()}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load users."));
  const parsed = parseAdminUsersPage(payload);
  if (!parsed) throw new Error("Could not load users.");
  return parsed;
}

export async function revokeUserSessions(id: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}/revoke-sessions`, {
      method: "POST",
    });
    if (response.ok) return null;
    const payload: unknown = await response.json().catch(() => null);
    return readAdminError(payload, "Could not sign this user out.");
  } catch {
    return "Could not reach the server. Check your connection and try again.";
  }
}

export async function setUserSuspension(
  id: string,
  change: { action: "suspend"; reason: string } | { action: "restore" },
): Promise<string | null> {
  try {
    const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}/suspension`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    });
    if (response.ok) return null;
    const payload: unknown = await response.json().catch(() => null);
    return readAdminError(payload, "Could not update this account.");
  } catch {
    return "Could not reach the server. Check your connection and try again.";
  }
}

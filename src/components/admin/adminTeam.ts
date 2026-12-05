import { ADMIN_ROLES, isAdminRole, type AdminRole } from "@/lib/admin-permissions";
import { readAdminError } from "./adminListings";

export interface AdminTeamMember {
  id: string;
  name: string;
  email: string;
  adminRole: AdminRole | null;
  createdAt: string;
  isYou: boolean;
}

export function parseAdminTeam(payload: unknown): AdminTeamMember[] | null {
  if (typeof payload !== "object" || payload === null) return null;
  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data)) return null;
  const members: AdminTeamMember[] = [];
  for (const raw of data) {
    if (typeof raw !== "object" || raw === null) return null;
    const m = raw as Record<string, unknown>;
    if (
      typeof m.id !== "string" || typeof m.name !== "string" || typeof m.email !== "string" ||
      typeof m.createdAt !== "string" || typeof m.isYou !== "boolean"
    ) {
      return null;
    }
    members.push({
      id: m.id, name: m.name, email: m.email, createdAt: m.createdAt, isYou: m.isYou,
      adminRole: isAdminRole(m.adminRole) ? m.adminRole : null,
    });
  }
  return members;
}

export async function fetchAdminTeam(signal?: AbortSignal): Promise<AdminTeamMember[]> {
  const response = await fetch("/api/admin/admins", { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load the admin team."));
  const parsed = parseAdminTeam(payload);
  if (!parsed) throw new Error("Could not load the admin team.");
  return parsed;
}

export async function changeAdminTier(id: string, adminRole: AdminRole): Promise<string | null> {
  if (!ADMIN_ROLES.includes(adminRole)) return "Choose a valid tier.";
  try {
    const response = await fetch(`/api/admin/admins/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminRole }),
    });
    if (response.ok) return null;
    const payload: unknown = await response.json().catch(() => null);
    return readAdminError(payload, "Could not change this admin's tier.");
  } catch {
    return "Could not reach the server. Check your connection and try again.";
  }
}

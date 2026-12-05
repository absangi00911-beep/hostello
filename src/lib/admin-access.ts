import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSafeErrorSummary } from "@/lib/safe-error";
import {
  adminCan,
  allowedAdminHrefs,
  isAdminRole,
  type AdminPermission,
  type AdminRole,
} from "./admin-permissions";

/**
 * The admin's tier is read from the database on every check, never from the sign-in
 * token. A tier change or demotion therefore takes effect on the very next request.
 */
export async function getAdminRole(userId: string): Promise<AdminRole | null> {
  const row = await db.user.findUnique({ where: { id: userId }, select: { adminRole: true } });
  return isAdminRole(row?.adminRole) ? row.adminRole : null;
}

/**
 * Call right after the route's existing sign-in and ADMIN-role checks.
 * Returns a ready 403 when this admin's tier lacks the permission, otherwise null.
 * Any failure to read the tier denies access.
 */
export async function denyUnlessAdminCan(
  session: { user: { id: string } },
  permission: AdminPermission,
): Promise<NextResponse | null> {
  try {
    const role = await getAdminRole(session.user.id);
    if (adminCan(role, permission)) return null;
    return NextResponse.json(
      { error: "Your admin role does not allow this action." },
      { status: 403 },
    );
  } catch (error) {
    console.error("[admin-access] could not verify admin tier", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not verify your admin access." }, { status: 500 });
  }
}

/** For server pages: the admin's tier and the screens it may open. */
export async function getAdminPageAccess(
  userId: string,
): Promise<{ adminRole: AdminRole | null; allowedHrefs: string[] }> {
  const adminRole = await getAdminRole(userId);
  return { adminRole, allowedHrefs: allowedAdminHrefs(adminRole) };
}

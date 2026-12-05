import { db } from "@/lib/db";
import { getSafeErrorSummary } from "@/lib/safe-error";

export const ADMIN_AUDIT_ACTIONS = [
  "user.suspend",
  "user.restore",
  "user.revoke_sessions",
  "verification.approve",
  "verification.reject",
  "listing.verify",
  "listing.suspend",
  "listing.activate",
  "listing.feature",
  "listing.unfeature",
  "roommate_post.delete",
  "review.delete",
  "admin.role_change",
  "search.sync_all",
  "search.sync_single",
  "search.remove",
] as const;

export type AdminAuditAction = (typeof ADMIN_AUDIT_ACTIONS)[number];
export type AdminAuditTargetType = "user" | "hostel" | "roommate_post" | "review" | "search_index";

const MAX_DETAIL = 500;

/**
 * Append one audit row. Call it after the action has succeeded.
 *
 * It never throws: a failed audit write must not undo or hide an action that
 * already happened, so the failure is logged and swallowed instead.
 */
export async function recordAdminAudit(input: {
  actorId: string;
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId?: string | null;
  detail?: string | null;
}): Promise<void> {
  try {
    await db.adminAuditEvent.create({
      data: {
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        detail: input.detail ? input.detail.slice(0, MAX_DETAIL) : null,
      },
    });
  } catch (error) {
    console.error("[admin-audit] could not record event", {
      action: input.action,
      error: getSafeErrorSummary(error),
    });
  }
}

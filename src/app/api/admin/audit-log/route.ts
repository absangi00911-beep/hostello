// Path: src/app/api/admin/audit-log/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { parsePagination } from "@/lib/pagination";
import { getSafeErrorSummary } from "@/lib/safe-error";

/** Filter groups map to the action prefix recorded by recordAdminAudit. */
const GROUP_PREFIX: Record<string, string> = {
  users: "user.",
  verifications: "verification.",
  listings: "listing.",
  roommates: "roommate_post.",
  reviews: "review.",
  admins: "admin.",
  search: "search.",
};

/** GET /api/admin/audit-log?group=&page=&limit= — newest admin actions first. */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "audit.view");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  const group = req.nextUrl.searchParams.get("group");
  if (group && !(group in GROUP_PREFIX)) {
    return NextResponse.json({ error: "Invalid filter." }, { status: 400 });
  }
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams, {
    defaultLimit: 30,
    maxLimit: 50,
  });
  const where = group ? { action: { startsWith: GROUP_PREFIX[group] } } : {};

  try {
    const [events, total] = await Promise.all([
      db.adminAuditEvent.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take: limit,
      }),
      db.adminAuditEvent.count({ where }),
    ]);

    // Actors can be deleted later; those rows still show, as a former admin.
    const actorIds = [...new Set(events.map((event) => event.actorId))];
    const actors = actorIds.length
      ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
      : [];
    const actorNames = new Map(actors.map((actor) => [actor.id, actor.name]));

    const data = events.map((event) => ({
      id: event.id,
      action: event.action,
      actorName: actorNames.get(event.actorId) ?? null,
      targetType: event.targetType,
      targetId: event.targetId,
      detail: event.detail,
      createdAt: event.createdAt.toISOString(),
    }));

    return NextResponse.json(
      { data, total, page, limit, hasMore: skip + data.length < total },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/audit-log]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load the audit log." }, { status: 500 });
  }
}

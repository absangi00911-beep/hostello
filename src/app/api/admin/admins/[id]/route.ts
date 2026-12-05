// Path: src/app/api/admin/admins/[id]/route.ts
import { z } from "zod";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { recordAdminAudit } from "@/lib/admin-audit";
import { ADMIN_ROLES } from "@/lib/admin-permissions";
import { readBoundedJson } from "@/lib/bounded-json";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isBoundedRouteParam } from "@/lib/route-params";
import { getSafeErrorSummary } from "@/lib/safe-error";

const bodySchema = z.object({ adminRole: z.enum(ADMIN_ROLES) });

type Outcome =
  | { ok: true; from: string | null }
  | { ok: false; status: number; error: string };

/**
 * PATCH /api/admin/admins/:id  { adminRole }
 *
 * Super admins only. Changes the tier of an existing admin account; it never turns
 * a student or owner into an admin. Two rules keep the team from locking itself out:
 * nobody changes their own tier, and the last Super admin cannot be demoted.
 * The change applies on the target's very next request because tiers are read live.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "admins.manage");
  if (denied) return denied;

  const limit = await rateLimit(`admin-tier-change:${session.user.id}`, { limit: 20, windowMs: 60_000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many tier changes. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) },
      },
    );
  }

  const { id } = await params;
  if (!isBoundedRouteParam(id)) {
    return NextResponse.json({ error: "Invalid admin." }, { status: 400 });
  }
  if (id === session.user.id) {
    return NextResponse.json({ error: "You cannot change your own tier." }, { status: 403 });
  }

  const bounded = await readBoundedJson(req, 512);
  if (!bounded.ok) {
    return NextResponse.json({ error: bounded.error }, { status: bounded.status });
  }
  const body = bodySchema.safeParse(bounded.data);
  if (!body.success) {
    return NextResponse.json({ error: "Choose Moderator, Finance or Super admin." }, { status: 400 });
  }
  const next = body.data.adminRole;

  try {
    const outcome = await db.$transaction(async (tx): Promise<Outcome> => {
      const target = await tx.user.findUnique({
        where: { id },
        select: { id: true, role: true, adminRole: true },
      });
      if (!target) return { ok: false, status: 404, error: "Admin not found." };
      if (target.role !== "ADMIN") {
        return { ok: false, status: 409, error: "Only existing admin accounts have a tier." };
      }
      if (target.adminRole === next) {
        return { ok: false, status: 409, error: "This admin already has that tier." };
      }
      if (target.adminRole === "SUPER_ADMIN") {
        const others = await tx.user.count({
          where: { role: "ADMIN", adminRole: "SUPER_ADMIN", id: { not: id } },
        });
        if (others === 0) {
          return { ok: false, status: 409, error: "There must always be at least one Super admin." };
        }
      }
      await tx.user.update({ where: { id }, data: { adminRole: next } });
      return { ok: true, from: target.adminRole };
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    await recordAdminAudit({
      actorId: session.user.id,
      action: "admin.role_change",
      targetType: "user",
      targetId: id,
      detail: `${outcome.from ?? "No tier"} → ${next}`,
    });
    console.warn("[admin] tier changed", { adminId: session.user.id, userId: id, to: next });
    return NextResponse.json({ data: { id, adminRole: next } });
  } catch (error) {
    console.error("[PATCH /api/admin/admins/:id]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not change this admin's tier." }, { status: 500 });
  }
}

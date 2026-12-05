// Path: src/app/api/admin/users/[id]/suspension/route.ts
import { z } from "zod";
import { type NextRequest, NextResponse } from "next/server";
import { auth, invalidateLocalSessionCache } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { recordAdminAudit } from "@/lib/admin-audit";
import { db } from "@/lib/db";
import { readBoundedJson } from "@/lib/bounded-json";
import { rateLimit } from "@/lib/rate-limit";
import { isBoundedRouteParam } from "@/lib/route-params";
import { getSafeErrorSummary } from "@/lib/safe-error";

const MAX_BODY_BYTES = 2_048;

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().min(3).max(500),
  }),
  z.object({ action: z.literal("restore") }),
]);

/**
 * POST /api/admin/users/:id/suspension
 *
 * suspend: records who and why, blocks every sign-in method, and revokes all
 *          existing sessions in the same update.
 * restore: clears the suspension. The person signs in again normally.
 *
 * Admin accounts, and the caller's own account, can never be suspended.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "users.manage");
  if (denied) return denied;

  const limit = await rateLimit(`admin-suspension:${session.user.id}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many account actions. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) },
      },
    );
  }

  const { id } = await params;
  if (!isBoundedRouteParam(id)) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  const bounded = await readBoundedJson(req, MAX_BODY_BYTES);
  if (!bounded.ok) {
    return NextResponse.json({ error: bounded.error }, { status: bounded.status });
  }
  const body = bodySchema.safeParse(bounded.data);
  if (!body.success) {
    return NextResponse.json(
      { error: "Give a reason of 3 to 500 characters to suspend an account." },
      { status: 400 },
    );
  }

  try {
    const target = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true, suspendedAt: true },
    });
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (target.role === "ADMIN" || target.id === session.user.id) {
      return NextResponse.json(
        { error: "Admin accounts cannot be suspended from here." },
        { status: 403 },
      );
    }

    if (body.data.action === "suspend") {
      if (target.suspendedAt) {
        return NextResponse.json({ error: "This account is already suspended." }, { status: 409 });
      }
      await db.user.update({
        where: { id },
        data: {
          suspendedAt: new Date(),
          suspendedReason: body.data.reason,
          suspendedById: session.user.id,
          // Revokes every existing session in the same write.
          tokenVersion: { increment: 1 },
        },
      });
      await invalidateLocalSessionCache(id);
    } else {
      if (!target.suspendedAt) {
        return NextResponse.json({ error: "This account is not suspended." }, { status: 409 });
      }
      await db.user.update({
        where: { id },
        data: { suspendedAt: null, suspendedReason: null, suspendedById: null },
      });
    }

    await recordAdminAudit({
      actorId: session.user.id,
      action: body.data.action === "suspend" ? "user.suspend" : "user.restore",
      targetType: "user",
      targetId: id,
      detail: body.data.action === "suspend" ? body.data.reason : null,
    });
    console.warn("[admin] account suspension changed", {
      adminId: session.user.id,
      userId: id,
      action: body.data.action,
    });
    return NextResponse.json({ data: { id, suspended: body.data.action === "suspend" } });
  } catch (error) {
    console.error("[POST /api/admin/users/:id/suspension]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not update this account." }, { status: 500 });
  }
}

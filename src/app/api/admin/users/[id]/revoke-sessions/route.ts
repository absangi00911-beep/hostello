// Path: src/app/api/admin/users/[id]/revoke-sessions/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { auth, invalidateLocalSessionCache } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { recordAdminAudit } from "@/lib/admin-audit";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

/**
 * POST /api/admin/users/:id/revoke-sessions
 *
 * Signs a student or owner out of every device by bumping tokenVersion, the
 * same mechanism password reset uses. Admin accounts cannot be targeted, so
 * one admin cannot lock out another.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "users.manage");
  if (denied) return denied;

  const limit = await rateLimit(`admin-revoke-sessions:${session.user.id}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many sign-out actions. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) },
      },
    );
  }

  const { id } = await params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  try {
    const target = await db.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (target.role === "ADMIN") {
      return NextResponse.json(
        { error: "Admin accounts cannot be signed out from here." },
        { status: 403 },
      );
    }

    await db.user.update({ where: { id }, data: { tokenVersion: { increment: 1 } } });
    // Awaited so this instance stops trusting the old token immediately.
    await invalidateLocalSessionCache(id);

    await recordAdminAudit({
      actorId: session.user.id,
      action: "user.revoke_sessions",
      targetType: "user",
      targetId: id,
    });
    console.warn("[admin] sessions revoked", { adminId: session.user.id, userId: id });
    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error("[POST /api/admin/users/:id/revoke-sessions]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not sign this user out." }, { status: 500 });
  }
}

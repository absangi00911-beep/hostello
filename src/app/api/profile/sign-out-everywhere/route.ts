import { NextResponse } from "next/server";
import { auth, invalidateLocalSessionCache } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

/**
 * POST /api/profile/sign-out-everywhere
 *
 * Ends every session for the signed-in user, including this one, by bumping
 * their token version (the same mechanism a password change uses). The caller
 * should sign out locally afterwards and send the user to the login page.
 */
export async function POST() {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limit = await rateLimit(`sign-out-everywhere:${session.user.id}`, {
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) },
        },
      );
    }

    await db.user.update({
      where: { id: session.user.id },
      data: { tokenVersion: { increment: 1 } },
    });
    // Other instances notice the new version on their next session check.
    await invalidateLocalSessionCache(session.user.id);

    return NextResponse.json({ message: "Signed out everywhere. Please sign in again." });
  } catch (err) {
    console.error("[POST /api/profile/sign-out-everywhere]", getSafeErrorSummary(err));
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

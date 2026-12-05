// Path: src/app/api/admin/admins/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { denyUnlessAdminCan } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { enforceAdminReadLimit } from "@/lib/admin-read-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";

/** GET /api/admin/admins — every admin account and its permission tier. */
export async function GET() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const denied = await denyUnlessAdminCan(session, "admins.manage");
  if (denied) return denied;
  const limited = await enforceAdminReadLimit(session.user.id);
  if (limited) return limited;

  try {
    const admins = await db.user.findMany({
      where: { role: "ADMIN" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 100,
      select: { id: true, name: true, email: true, adminRole: true, createdAt: true },
    });
    return NextResponse.json(
      {
        data: admins.map((admin) => ({
          id: admin.id,
          name: admin.name,
          email: admin.email,
          adminRole: admin.adminRole,
          createdAt: admin.createdAt.toISOString(),
          isYou: admin.id === session.user.id,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/admin/admins]", getSafeErrorSummary(error));
    return NextResponse.json({ error: "Could not load the admin team." }, { status: 500 });
  }
}

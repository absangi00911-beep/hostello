import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminFollowUpsPage } from "@/components/admin/AdminFollowUpsPage";
import { auth } from "@/lib/auth/config";
import { getAdminPageAccess } from "@/lib/admin-access";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";

export const metadata: Metadata = { title: "Follow-ups" };

export default async function AdminFollowUpsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/follow-ups")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  const access = await getAdminPageAccess(session.user.id);

  return (
    <AdminShell
      activeHref="/admin/follow-ups"
      allowedHrefs={access.allowedHrefs}
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      {access.allowedHrefs.includes("/admin/follow-ups") ? (
        <>
      <AdminFollowUpsPage />
        </>
      ) : (
        <AdminNoAccess hasTier={access.adminRole !== null} />
      )}
    </AdminShell>
  );
}

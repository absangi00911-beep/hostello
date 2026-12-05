import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminOverviewPage } from "@/components/admin/AdminOverviewPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";
import { getAdminPageAccess } from "@/lib/admin-access";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin")}`);
  }

  // Everything behind this page is admin-only; other roles go to their account area.
  if (session.user.role !== "ADMIN") {
    redirect(session.user.role === "OWNER" ? "/owner" : "/profile");
  }

  const access = await getAdminPageAccess(session.user.id);

  return (
    <AdminShell
      activeHref="/admin"
      allowedHrefs={access.allowedHrefs}
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      {access.allowedHrefs.includes("/admin") ? (
        <>
      <AdminOverviewPage />
        </>
      ) : (
        <AdminNoAccess hasTier={access.adminRole !== null} />
      )}
    </AdminShell>
  );
}

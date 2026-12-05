import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminRoommateReportsPage } from "@/components/admin/AdminRoommateReportsPage";
import { auth } from "@/lib/auth/config";
import { getAdminPageAccess } from "@/lib/admin-access";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";

export const metadata: Metadata = { title: "Roommate reports" };

export default async function AdminRoommateReportsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/roommate-reports")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  const access = await getAdminPageAccess(session.user.id);

  return (
    <AdminShell
      activeHref="/admin/roommate-reports"
      allowedHrefs={access.allowedHrefs}
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      {access.allowedHrefs.includes("/admin/roommate-reports") ? (
        <>
      <AdminRoommateReportsPage />
        </>
      ) : (
        <AdminNoAccess hasTier={access.adminRole !== null} />
      )}
    </AdminShell>
  );
}

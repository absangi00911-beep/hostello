import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPaymentEventsPage } from "@/components/admin/AdminPaymentEventsPage";
import { auth } from "@/lib/auth/config";
import { getAdminPageAccess } from "@/lib/admin-access";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";

export const metadata: Metadata = { title: "Payment events" };

export default async function AdminPaymentEventsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/payment-events")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  const access = await getAdminPageAccess(session.user.id);

  return (
    <AdminShell
      activeHref="/admin/payment-events"
      allowedHrefs={access.allowedHrefs}
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      {access.allowedHrefs.includes("/admin/payment-events") ? (
        <>
      <AdminPaymentEventsPage />
        </>
      ) : (
        <AdminNoAccess hasTier={access.adminRole !== null} />
      )}
    </AdminShell>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminBookingDetailPage } from "@/components/admin/AdminBookingDetailPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";
import { getAdminPageAccess } from "@/lib/admin-access";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";

export const metadata: Metadata = { title: "Booking detail" };

export default async function AdminBookingDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/bookings")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  const access = await getAdminPageAccess(session.user.id);

  const { id } = await params;
  if (!id || id.length > 64) notFound();

  return (
    <AdminShell
      activeHref="/admin/bookings"
      allowedHrefs={access.allowedHrefs}
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      {access.allowedHrefs.includes("/admin/bookings") ? (
        <>
      <AdminBookingDetailPage id={id} />
        </>
      ) : (
        <AdminNoAccess hasTier={access.adminRole !== null} />
      )}
    </AdminShell>
  );
}

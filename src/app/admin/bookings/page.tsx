import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminBookingsPage } from "@/components/admin/AdminBookingsPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Bookings" };

export default async function AdminBookingsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/bookings")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/bookings"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminBookingsPage />
    </AdminShell>
  );
}

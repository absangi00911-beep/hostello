import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminListingsPage } from "@/components/admin/AdminListingsPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Listing review" };

export default async function AdminListingsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/listings")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/listings"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminListingsPage />
    </AdminShell>
  );
}

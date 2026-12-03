import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSearchSyncPage } from "@/components/admin/AdminSearchSyncPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Search index" };

export default async function AdminSearchSyncRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/search-sync")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/search-sync"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminSearchSyncPage />
    </AdminShell>
  );
}

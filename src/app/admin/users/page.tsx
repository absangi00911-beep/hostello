import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUsersPage } from "@/components/admin/AdminUsersPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/users")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/users"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminUsersPage />
    </AdminShell>
  );
}

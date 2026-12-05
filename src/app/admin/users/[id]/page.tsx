import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminUserDetailPage } from "@/components/admin/AdminUserDetailPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "User detail" };

export default async function AdminUserDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/users")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  const { id } = await params;
  if (!id || id.length > 128) notFound();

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
      <AdminUserDetailPage userId={id} />
    </AdminShell>
  );
}

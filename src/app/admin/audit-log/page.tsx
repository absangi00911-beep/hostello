import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminAuditPage } from "@/components/admin/AdminAuditPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Audit log" };

export default async function AdminAuditRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/audit-log")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/audit-log"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminAuditPage />
    </AdminShell>
  );
}

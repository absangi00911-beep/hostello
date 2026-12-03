import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminOverviewPage } from "@/components/admin/AdminOverviewPage";
import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth/config";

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

  return (
    <AdminShell
      activeHref="/admin"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminOverviewPage />
    </AdminShell>
  );
}

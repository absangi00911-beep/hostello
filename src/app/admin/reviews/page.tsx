import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminReviewsPage } from "@/components/admin/AdminReviewsPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviewsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin/reviews")}`);
  }

  if (session.user.role !== "ADMIN") {
    notFound();
  }

  return (
    <AdminShell
      activeHref="/admin/reviews"
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AdminReviewsPage />
    </AdminShell>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AnalyticsPage } from "@/components/owner/AnalyticsPage";
import { OwnerShell } from "@/components/owner/OwnerShell";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Analytics" };

export default async function OwnerAnalyticsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/owner/analytics")}`);
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin");
  }

  if (session.user.role !== "OWNER") {
    notFound();
  }

  return (
    <OwnerShell
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <AnalyticsPage />
    </OwnerShell>
  );
}

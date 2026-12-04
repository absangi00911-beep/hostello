import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { PriceAlertsPage } from "@/components/student/PriceAlertsPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Price alerts" };

export default async function PriceAlertsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/student/price-alerts")}`);
  }
  if (session.user.role !== "STUDENT") notFound();

  return (
    <StudentShell
      active="price-alerts"
      description="We email you when a saved hostel’s monthly rent drops below the price you set."
      title="Price alerts"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <PriceAlertsPage />
    </StudentShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { TripsPage } from "@/components/student/TripsPage";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Bookings" };

export default async function TripsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/trips")}`);
  }

  if (session.user.role !== "STUDENT") {
    redirect(session.user.role === "OWNER" ? "/owner" : "/admin");
  }

  return (
    <StudentShell
      actions={
        <Link className={`${buttonClassName("primary")} max-[720px]:hidden`} href="/search">
          Find a hostel
        </Link>
      }
      active="trips"
      description="Your hostel bookings, payments and stay dates."
      title="Bookings"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <TripsPage />
    </StudentShell>
  );
}

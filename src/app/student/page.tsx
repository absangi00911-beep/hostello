import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { StudentDashboard } from "@/components/student/StudentDashboard";
import { firstName, greetingFor } from "@/components/student/kit/format";
import { buttonClassName } from "@/components/ui/buttonStyles";
import Link from "next/link";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Overview" };

export default async function StudentOverviewRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/student")}`);
  }

  if (session.user.role !== "STUDENT") {
    redirect(session.user.role === "OWNER" ? "/owner" : "/admin");
  }

  const name = session.user.name?.trim();

  return (
    <StudentShell
      actions={
        <Link className={`${buttonClassName("primary")} max-[720px]:hidden`} href="/search">
          Find a hostel
        </Link>
      }
      active="overview"
      description="Your stays, saved hostels and anything waiting on you."
      title={name ? `${greetingFor(new Date())}, ${firstName(name)}` : "Overview"}
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <StudentDashboard />
    </StudentShell>
  );
}

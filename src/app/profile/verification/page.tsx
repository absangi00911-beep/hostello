import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { StudentVerificationPage } from "@/components/student/StudentVerificationPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Student verification" };

export default async function StudentVerificationRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/profile/verification")}`);
  }

  if (session.user.role !== "STUDENT") {
    notFound();
  }

  return (
    <StudentShell
      active="settings"
      back={{ href: "/profile", label: "Settings" }}
      description="Upload a student ID or enrollment document. Only the HostelLo review team can view it."
      title="Student verification"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <StudentVerificationPage />
    </StudentShell>
  );
}

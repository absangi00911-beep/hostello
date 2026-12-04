import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { ProfilePage } from "@/components/student/ProfilePage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Settings" };

export default async function ProfileRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
  }

  if (session.user.role !== "STUDENT") {
    redirect(session.user.role === "OWNER" ? "/owner" : "/admin");
  }

  return (
    <StudentShell
      active="settings"
      description="Your details, verification and email preferences."
      title="Settings"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <ProfilePage />
    </StudentShell>
  );
}

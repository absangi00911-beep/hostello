import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StudentShell } from "@/components/layout/StudentShell";
import { OwnerPageHeader } from "@/components/owner/OwnerPageHeader";
import { NotificationsPage } from "@/components/notifications/NotificationsPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/notifications")}`);
  }

  const user = {
    name: session.user.name,
    email: session.user.email,
    avatar: session.user.image,
    role: session.user.role,
  };

  if (session.user.role === "STUDENT") {
    return (
      <StudentShell
        active="notifications"
        description="Booking updates and alert matches."
        title="Notifications"
        user={user}
      >
        <NotificationsPage embedded role="STUDENT" />
      </StudentShell>
    );
  }

  return (
    <>
      {session.user.role === "OWNER" ? (
        <OwnerPageHeader user={user} />
      ) : (
        <AdminPageHeader user={user} />
      )}
      <NotificationsPage role={session.user.role} />
    </>
  );
}

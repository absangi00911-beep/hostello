import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { WishlistsPage } from "@/components/student/WishlistsPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Wishlists" };

export default async function WishlistsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/wishlists")}`);
  }

  if (session.user.role !== "STUDENT") {
    redirect(session.user.role === "OWNER" ? "/owner" : "/admin");
  }

  return (
    <StudentShell
      active="wishlists"
      description="Hostels you have saved for later."
      title="Wishlists"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <WishlistsPage />
    </StudentShell>
  );
}

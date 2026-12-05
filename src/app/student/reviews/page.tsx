import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { ReviewsPage } from "@/components/student/ReviewsPage";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/student/reviews")}`);
  }
  if (session.user.role !== "STUDENT") notFound();

  return (
    <StudentShell
      active="reviews"
      description="What you have told other students about the places you have stayed."
      title="Reviews"
      user={{
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }}
    >
      <ReviewsPage />
    </StudentShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ListingForm } from "@/components/owner/ListingForm";
import { OwnerPageHeader } from "@/components/owner/OwnerPageHeader";
import { OWNER_WORKSPACE_NAVIGATION } from "@/components/owner/ownerNavigation";
import { auth } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Add a listing" };

export default async function NewListingRoute() {
  const session = await auth();

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/owner/listings/new")}`);
  }

  // Only owners can create listings (POST /api/hostels rejects everyone else).
  if (session.user.role !== "OWNER") {
    notFound();
  }

  return (
    <WorkspaceShell
      activeHref="/owner"
      navigation={OWNER_WORKSPACE_NAVIGATION}
      header={
        <OwnerPageHeader
          user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
        />
      }
    >
      <main id="main-content" className="w-full max-w-3xl pb-20 pt-8 md:pt-10">
        <Link
          className="inline-flex min-h-11 items-center text-label font-semibold text-brand hover:underline"
          href="/owner"
        >
          ← Back to dashboard
        </Link>
        <h1 className="mb-0 mt-1 text-page-title font-semibold tracking-[-0.03em] text-ink">
          Add a listing
        </h1>
        <p className="mb-6 mt-2 text-body text-muted">
          Tell students about your hostel. You can submit once the details and
          at least one room type are filled in.
        </p>
        <ListingForm />
      </main>
    </WorkspaceShell>
  );
}

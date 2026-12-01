import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ListingForm } from "@/components/owner/ListingForm";
import { ListingStatusActions } from "@/components/owner/ListingStatusActions";
import { OwnerPageHeader } from "@/components/owner/OwnerPageHeader";
import { getListingStatusLabel } from "@/components/owner/ownerListings";
import { OWNER_WORKSPACE_NAVIGATION } from "@/components/owner/ownerNavigation";
import { auth } from "@/lib/auth/config";
import { getOwnerListingForEdit } from "@/lib/owner-listing";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/owner/listings/${id}/edit`)}`,
    );
  }

  // The PATCH route only accepts owners, and listings are scoped by ownerId.
  if (session.user.role !== "OWNER") {
    notFound();
  }

  const listing = await getOwnerListingForEdit(session.user.id, id);
  if (!listing) {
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
          Edit listing
        </h1>
        <p className="mb-6 mt-2 text-body text-muted">
          {listing.name} · {getListingStatusLabel(listing.status)}
        </p>
        {listing.status === "SUSPENDED" ? (
          <p
            className="rounded-xl bg-surface-muted px-4 py-3 text-body text-ink"
            role="note"
          >
            This listing is suspended and can&apos;t be edited.{" "}
            <Link className="font-semibold text-brand hover:underline" href="/contact">
              Contact support
            </Link>{" "}
            to find out why.
          </p>
        ) : (
          <>
            <ListingStatusActions hostelId={listing.id} status={listing.status} />
            <ListingForm existing={{ id: listing.id, listing }} />
          </>
        )}
      </main>
    </WorkspaceShell>
  );
}

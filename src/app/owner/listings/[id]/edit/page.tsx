import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ListingForm } from "@/components/owner/ListingForm";
import { ListingStatusActions } from "@/components/owner/ListingStatusActions";
import { OwnerShell } from "@/components/owner/OwnerShell";
import { InlineLink, PageHeader } from "@/components/owner/ownerUi";
import { getListingStatusLabel } from "@/components/owner/ownerListings";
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
    <OwnerShell
      user={{
            name: session.user.name,
            email: session.user.email,
            avatar: session.user.image,
            role: session.user.role,
          }}
    >
      <main id="main-content" className="mx-auto w-full max-w-[60rem]">
        <InlineLink href="/owner">← Back to dashboard</InlineLink>
        <PageHeader
          description={`${listing.name} · ${getListingStatusLabel(listing.status)}`}
          title="Edit listing"
        />
        {listing.status === "SUSPENDED" ? (
          <p
            className="rounded-xl border border-line bg-surface px-4 py-3 text-body text-ink"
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
    </OwnerShell>
  );
}

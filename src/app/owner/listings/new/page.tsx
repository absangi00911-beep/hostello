import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ListingForm } from "@/components/owner/ListingForm";
import { OwnerShell } from "@/components/owner/OwnerShell";
import { InlineLink, PageHeader } from "@/components/owner/ownerUi";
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
          description="Tell students about your hostel. You can submit once the details and at least one room type are filled in."
          title="Add a listing"
        />
        <ListingForm />
      </main>
    </OwnerShell>
  );
}

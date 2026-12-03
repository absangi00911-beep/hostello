import type { Metadata } from "next";
import { LegalPlaceholderPage } from "@/components/legal/LegalPlaceholderPage";
import { getHeaderUser } from "@/lib/auth/header-user";

// Placeholder text only, so keep it out of search results until the real policy is published.
export const metadata: Metadata = {
  title: "Terms",
  robots: { index: false, follow: true },
};

export default async function TermsPage() {
  return (
    <LegalPlaceholderPage title="Terms of Service" user={await getHeaderUser()} />
  );
}

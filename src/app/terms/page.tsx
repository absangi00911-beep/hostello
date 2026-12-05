import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/LegalDocumentPage";
import { TERMS_OF_SERVICE } from "@/content/legal/terms";
import { getHeaderUser } from "@/lib/auth/header-user";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms for using HostelLo to find and book hostel rooms in Pakistan, or to list a hostel.",
};

export default async function TermsPage() {
  return (
    <LegalDocumentPage document={TERMS_OF_SERVICE} user={await getHeaderUser()} />
  );
}

import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/LegalDocumentPage";
import { PRIVACY_POLICY } from "@/content/legal/privacy";
import { getHeaderUser } from "@/lib/auth/header-user";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What personal information HostelLo collects, why, who sees it, how long we keep it and the choices you have.",
};

export default async function PrivacyPage() {
  return (
    <LegalDocumentPage document={PRIVACY_POLICY} user={await getHeaderUser()} />
  );
}

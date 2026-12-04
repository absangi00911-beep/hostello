import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SkipLink } from "@/components/layout/SkipLink";
import { LoginDialogProvider } from "@/components/auth/LoginDialogProvider";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { getConfiguredSignInMethods } from "@/lib/auth/sign-in-methods";
import { isCspEnforced } from "@/lib/csp";
import { buildRootMetadata } from "@/lib/site-metadata";
import "./globals.css";

const inter = Inter({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-inter",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export const metadata: Metadata = buildRootMetadata();

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A nonce exists only per request, so when the nonce policy is enforced no page may be
  // prerendered at build time: its inline scripts would carry no nonce and be blocked.
  if (isCspEnforced()) await connection();

  const signInMethods = getConfiguredSignInMethods();

  return (
    <html className={inter.variable} lang="en">
      <body className="group/body flex min-h-dvh flex-col bg-canvas text-ink">
        <SkipLink />
        <MotionProvider>
          <LoginDialogProvider
            emailCodeEnabled={signInMethods.emailCode}
            googleEnabled={signInMethods.google}
          >
            {children}
            <SiteFooter />
          </LoginDialogProvider>
        </MotionProvider>
      </body>
    </html>
  );
}

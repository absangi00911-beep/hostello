import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/auth/BrowseAccountMenu", () => ({
  BrowseAccountMenu: () => <div data-testid="account-menu" />,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/auth/header-user", () => ({
  getHeaderUser: async () => null,
}));

import PrivacyPage, { metadata as privacyMetadata } from "../privacy/page";
import TermsPage, { metadata as termsMetadata } from "./page";
import { STATIC_SITEMAP_PATHS } from "@/lib/sitemap";

describe("legal pages", () => {
  it("publishes the Terms of Service", async () => {
    const markup = renderToStaticMarkup(await TermsPage());

    expect(markup).toContain("HostelLo Terms of Service");
    expect(markup).toContain("Last updated 4 December 2026");
    expect(markup).toContain('id="section-1"');
    expect(markup).toContain('id="section-24"');
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain("<table");
    expect(markup).toContain("<header");
    expect(markup).not.toContain("Published content is not yet available");
  });

  it("publishes the Privacy Policy", async () => {
    const markup = renderToStaticMarkup(await PrivacyPage());

    expect(markup).toContain("HostelLo Privacy Policy");
    expect(markup).toContain("Last updated 5 December 2026");
    expect(markup).toContain('id="section-13"');
    expect(markup).toContain('href="mailto:privacy@hostello.pk"');
    expect(markup).toContain("<table");
    expect(markup).toContain("<header");
    expect(markup).not.toContain("Published content is not yet available");
  });

  it("lets search engines index both pages and lists them in the sitemap", () => {
    expect(termsMetadata.robots).toBeUndefined();
    expect(privacyMetadata.robots).toBeUndefined();
    expect(termsMetadata.title).toBe("Terms of Service");
    expect(privacyMetadata.title).toBe("Privacy Policy");
    expect(STATIC_SITEMAP_PATHS).toContain("/terms");
    expect(STATIC_SITEMAP_PATHS).toContain("/privacy");
  });
});

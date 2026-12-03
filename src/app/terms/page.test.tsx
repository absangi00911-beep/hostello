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

describe("legal placeholder pages", () => {
  it("marks terms as an unpublished placeholder", async () => {
    const markup = renderToStaticMarkup(await TermsPage());

    expect(markup).toContain("Terms of Service");
    expect(markup).toContain("placeholder");
    expect(markup).toContain("<header");
  });

  it("marks privacy as an unpublished placeholder", async () => {
    const markup = renderToStaticMarkup(await PrivacyPage());

    expect(markup).toContain("Privacy Policy");
    expect(markup).toContain("placeholder");
    expect(markup).toContain("Published content is not yet available");
    expect(markup).toContain("<header");
  });

  it("keeps both placeholders out of search results and the sitemap", () => {
    expect(termsMetadata.robots).toEqual({ index: false, follow: true });
    expect(privacyMetadata.robots).toEqual({ index: false, follow: true });
    expect(STATIC_SITEMAP_PATHS).not.toContain("/terms");
    expect(STATIC_SITEMAP_PATHS).not.toContain("/privacy");
  });
});

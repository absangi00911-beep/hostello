import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/auth/BrowseAccountMenu", () => ({
  BrowseAccountMenu: () => <div data-testid="account-menu" />,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { LegalDocumentPage } from "./LegalDocumentPage";

const DOCUMENT = {
  updated: "2026-12-05",
  markdown: `
# Sample Policy

A short summary before the sections.

## 1. First

**1.1 Intro.** Write to privacy@hostello.pk or see [the terms](https://hostello.pk/terms).

- bullet one
- bullet two

## 2. Second

1. step one
2. step two

| For | Contact |
| --- | --- |
| Help | support@hostello.pk |

## 3. Third

Plain text with [a safe link](https://example.com/a) and [a bad one](javascript:alert(1)).
`,
};

describe("LegalDocumentPage", () => {
  const markup = renderToStaticMarkup(<LegalDocumentPage document={DOCUMENT} />);

  it("shows the title, the update date and the site header", () => {
    expect(markup).toContain("<h1");
    expect(markup).toContain("Sample Policy");
    expect(markup).toContain("Last updated 5 December 2026");
    expect(markup).toContain("<header");
  });

  it("puts the summary before a contents list that links to each section", () => {
    expect(markup.indexOf("A short summary")).toBeLessThan(markup.indexOf('aria-label="Contents"'));
    expect(markup).toContain('href="#section-1"');
    expect(markup).toContain('href="#section-3"');
    expect(markup).toContain('<h2 id="section-2"');
  });

  it("renders lists, tables and links", () => {
    expect(markup).toContain("<ul");
    expect(markup).toContain("<ol");
    expect(markup).toContain('<th scope="col"');
    expect(markup).toContain('href="mailto:privacy@hostello.pk"');
    expect(markup).toContain('href="/terms"');
    expect(markup).toContain('href="https://example.com/a"');
    expect(markup).toContain('rel="noopener noreferrer"');
  });

  it("does not turn an unsafe link into a link", () => {
    expect(markup).not.toContain("javascript:");
    expect(markup).toContain("a bad one");
  });

  it("leaves out the contents list for a very short document", () => {
    const short = renderToStaticMarkup(
      <LegalDocumentPage document={{ updated: "2026-12-05", markdown: "# Short\n\n## 1. Only\n\nText." }} />,
    );

    expect(short).not.toContain('aria-label="Contents"');
  });
});

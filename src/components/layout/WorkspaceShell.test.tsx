import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkspaceShell, type WorkspaceNavigationItem } from "./WorkspaceShell";

const navigation: WorkspaceNavigationItem[] = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/bookings", label: "Bookings" },
];

describe("WorkspaceShell", () => {
  it("renders only supplied destinations and marks the active page", () => {
    const markup = renderToStaticMarkup(
      <WorkspaceShell
        activeHref="/owner/bookings"
        header={<header>HostelLo</header>}
        navigation={navigation}
      >
        <main id="main-content">
          <h1>Bookings</h1>
        </main>
      </WorkspaceShell>,
    );

    expect(markup).toContain('aria-label="Workspace navigation"');
    expect(markup).toContain('href="/owner">');
    expect(markup).toMatch(
      /<a\b(?=[^>]*href="\/owner\/bookings")(?=[^>]*aria-current="page")[^>]*>/,
    );
    expect(markup).toContain("HostelLo");
    expect(markup).toContain("<main id=\"main-content\">");
    expect(markup).not.toContain("Settings");
    expect(markup).not.toContain("Help Desk");
    // One current link in the disclosure and one in the desktop sidebar.
    expect(markup.match(/aria-current="page"/g)).toHaveLength(2);
  });

  it("uses the same width and gutters as the page headers", () => {
    const markup = renderToStaticMarkup(
      <WorkspaceShell
        activeHref="/owner"
        header={<header>HostelLo</header>}
        navigation={navigation}
      >
        <main>Page content</main>
      </WorkspaceShell>,
    );

    expect(markup).toContain(
      "w-[min(1920px,calc(100%-var(--page-gutter-mobile)))]",
    );
    expect(markup).toContain(
      "md:w-[min(1920px,calc(100%-var(--page-gutter-total)))]",
    );
    expect(markup).not.toContain("md:px-16");
    expect(markup).toContain("flex-1");
    expect(markup).not.toContain("min-h-dvh");
    expect(markup).not.toContain("min-h-screen");
  });

  it("collapses navigation into one labelled disclosure below lg and keeps a sidebar at lg", () => {
    const markup = renderToStaticMarkup(
      <WorkspaceShell
        activeHref="/owner/bookings"
        header={<header>HostelLo</header>}
        navigation={navigation}
      >
        <main>Page content</main>
      </WorkspaceShell>,
    );

    expect(markup).toContain("<details");
    expect(markup).toContain("lg:hidden");
    expect(markup).toContain("Menu: ");
    // The summary names the current page so the collapsed row is not a mystery button.
    expect(markup).toMatch(/<summary[^>]*>[\s\S]*Bookings[\s\S]*<\/summary>/);
    // Every destination is rendered once per layout (disclosure + sidebar).
    expect(markup.match(/href="\/owner\/bookings"/g)).toHaveLength(2);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// The address's query string, which decides the selected tab.
const nav = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(nav.search),
}));
// Rendering the page without the app's provider: the login dialog is not under test here.
vi.mock("@/components/auth/LoginDialogProvider", () => ({
  useLoginDialog: () => ({ openLogin: vi.fn() }),
}));

import ProductHome, { fetchSavedHostelSlugs } from "./ProductHome";

afterEach(() => {
  vi.unstubAllGlobals();
  nav.search = "";
});

describe("fetchSavedHostelSlugs", () => {
  it("collects saved slugs from every favorites page", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [{ slug: "first-hostel" }],
          hasMore: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [{ slug: "second-hostel" }],
          hasMore: false,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchSavedHostelSlugs(new AbortController().signal);

    expect(result).toEqual(new Set(["first-hostel", "second-hostel"]));
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/favorites?page=1&limit=50",
      "/api/favorites?page=2&limit=50",
    ]);
  });

  it("surfaces favorites API failures instead of returning an empty success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Favorites unavailable." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchSavedHostelSlugs(new AbortController().signal),
    ).rejects.toThrow("Favorites unavailable.");
  });
});

describe("ProductHome server rendering", () => {
  const listing = {
    id: "h1",
    slug: "green-view",
    name: "Green View Hostel",
    city: "Lahore",
    area: "Gulberg",
    pricePerMonth: 12000,
    coverImage: null,
    images: [],
    rating: 4.5,
    reviewCount: 3,
  };

  it("puts the server-rendered listings in the HTML", () => {
    const markup = renderToStaticMarkup(<ProductHome accountUser={null} initialHostels={[listing]} />);
    expect(markup).toContain("Green View Hostel");
  });

  it("renders no listings until the browser loads them when there are none from the server", () => {
    const markup = renderToStaticMarkup(<ProductHome accountUser={null} initialHostels={null} />);
    expect(markup).not.toContain("Green View Hostel");
    expect(markup).toContain("skeleton-shimmer");
    expect(markup).toContain('role="status"');
    expect(markup).toContain("Finding hostels…");
  });

  // The first selected tab button in the page (the header's), with its label.
  const selectedTab = (markup: string) =>
    markup.match(/<button aria-pressed="true"[^>]*>([\s\S]*?)<\/button>/)?.[1] ?? "";

  it("selects the tab the address names", () => {
    nav.search = "category=women";
    const markup = renderToStaticMarkup(
      <ProductHome accountUser={null} initialCategory="women" initialHostels={[listing]} />,
    );

    expect(selectedTab(markup)).toContain("Women-only");
  });

  it("selects the first tab for an unknown category in the address", () => {
    nav.search = "category=nope";
    const markup = renderToStaticMarkup(
      <ProductHome accountUser={null} initialHostels={[listing]} />,
    );

    expect(selectedTab(markup)).toContain("All hostels");
  });

  it("does not pass the server's listings off as another tab's", () => {
    // The address says women, but the listings in hand answer the first tab (a page restored
    // from the browser's history can carry such props): say so and keep them unusable.
    nav.search = "category=women";
    const markup = renderToStaticMarkup(
      <ProductHome accountUser={null} initialCategory="all" initialHostels={[listing]} />,
    );

    expect(markup).toContain("Loading women-only hostels…");
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain("inert");
  });

  it("explains an empty tab and offers a way back to all stays", () => {
    nav.search = "category=women";
    const markup = renderToStaticMarkup(
      <ProductHome accountUser={null} initialCategory="women" initialHostels={[]} />,
    );

    expect(markup).toContain("No women-only hostels right now.");
    expect(markup).toContain("Show all hostels");
    expect(markup).not.toContain("No active hostel listings yet.");
  });

  it("keeps the original message when there are no listings at all", () => {
    const markup = renderToStaticMarkup(<ProductHome accountUser={null} initialHostels={[]} />);

    expect(markup).toContain("No active hostel listings yet.");
    expect(markup).not.toContain("Show all hostels");
  });

  const lahorePage = { name: "Lahore", hostelCount: 42, href: "/hostels-in/lahore" };

  it("links a city row to the city's full list when the city has more hostels than the row shows", () => {
    const markup = renderToStaticMarkup(
      <ProductHome accountUser={null} cityPages={[lahorePage]} initialHostels={[listing]} />,
    );

    expect(markup).toContain('href="/hostels-in/lahore"');
    expect(markup).toContain("Show all 42");
  });

  it("does not offer the full list when the row already shows every hostel", () => {
    const markup = renderToStaticMarkup(
      <ProductHome
        accountUser={null}
        cityPages={[{ ...lahorePage, hostelCount: 1 }]}
        initialHostels={[listing]}
      />,
    );

    expect(markup).not.toContain("Show all");
  });

  it("does not offer the city's full list under a tab that shows only some of it", () => {
    nav.search = "category=women";
    const markup = renderToStaticMarkup(
      <ProductHome
        accountUser={null}
        cityPages={[lahorePage]}
        initialCategory="women"
        initialHostels={[listing]}
      />,
    );

    expect(markup).not.toContain("Show all 42");
  });
});

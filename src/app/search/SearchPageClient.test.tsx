import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SiteFooter } from "@/components/layout/SiteFooter";
import SearchPageClient from "./SearchPageClient";
import { getPaginationPages } from "./SearchPageClient";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/components/auth/LoginDialogProvider", () => ({
  useLoginDialog: () => ({ openLogin: vi.fn() }),
}));

vi.mock("@/components/auth/BrowseAccountActions", () => ({
  BrowseAccountActions: () => null,
}));

describe("SearchPageClient footer", () => {
  it("keeps the current search page in a centered pagination range", () => {
    expect(getPaginationPages(1, 12)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationPages(6, 12)).toEqual([4, 5, 6, 7, 8]);
    expect(getPaginationPages(12, 12)).toEqual([8, 9, 10, 11, 12]);
  });
  it("keeps the search navigation and relies on the canonical footer copyright", () => {
    const markup = renderToStaticMarkup(
      <>
        <SearchPageClient
          accountUser={null}
          initialQuery=""
          initialCity=""
          initialNearby={false}
          initialNearbyCoordinates={null}
          initialMoveInDate=""
          initialCheckOut=""
          initialGuests={1}
          initialFilters={{
            gender: "",
            minPrice: "",
            maxPrice: "",
            amenities: [],
            verified: false,
            sort: "newest",
          }}
          initialPage={1}
        />
        <SiteFooter />
      </>,
    );

    expect(markup).toContain("Support");
    expect(markup).toContain("For students");
    expect(markup).toContain("For hostel owners");
    expect(markup).toMatch(/<a[^>]*href="\/contact"[^>]*>Contact HostelLo<\/a>/);
    expect(markup).toContain('href="/search"');
    expect(markup).toContain('href="/signup?role=OWNER"');
    expect(markup).toContain('href="/terms"');
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain('href="/contact"');
    expect(markup).toContain("Made for student stays in Pakistan");
    expect(markup).toContain('aria-label="Main navigation"');
    expect(markup).toMatch(/<a\b(?=[^>]*aria-current="page")(?=[^>]*href="\/")[^>]*>/);
    expect(markup.match(/© \d{4} HostelLo/g)).toHaveLength(1);
    expect(markup.match(/<footer\b/g)).toHaveLength(1);
  });

  it("puts server-rendered results in the HTML, so crawlers and slow phones see listings immediately", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
        initialResults={{
          hostels: [
            { id: "h1", name: "Green View Hostel", city: "Lahore", area: "Gulberg", pricePerMonth: 12000, coverImage: null, images: [], rating: 4.5, reviewCount: 3 },
          ],
          total: 1,
        }}
      />,
    );

    expect(markup).toContain("Green View Hostel");
    expect(markup).toContain("Gulberg");
    expect(markup).not.toContain('aria-label="View details for Green View Hostel"');
    expect(markup).toContain("text-headline");
  });

  it("shows the city once when a listing has no area", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
        initialResults={{
          hostels: [
            { id: "h1", name: "Green View Hostel", city: "Lahore", area: "Gulberg", pricePerMonth: 12000, coverImage: null, images: [], rating: 4.5, reviewCount: 3 },
            { id: "h2", name: "Campus Stay", city: "Lahore", area: null, pricePerMonth: 9000, coverImage: null, images: [], rating: 0, reviewCount: 0 },
          ],
          total: 2,
        }}
      />,
    );

    expect(markup).toContain("Gulberg, Lahore");
    expect(markup).not.toContain("Lahore, Lahore");
    expect(markup).toMatch(/search-result-area[^>]*>Lahore<\/p>/);
  });

  it("lets result names and areas wrap to two lines instead of truncating them", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Rawalpindi"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
        initialResults={{
          hostels: [
            { id: "h1", name: "Airport Housing Society Co-ed Hostel", city: "Rawalpindi", area: "Airport Housing Society", pricePerMonth: 6250, coverImage: null, images: [], rating: 4, reviewCount: 2 },
          ],
          total: 1,
        }}
      />,
    );
    const titleClass = markup.match(
      /<h2 class="([^"]*)" id="search-hostel-title-h1"/,
    )?.[1];
    const areaClass = markup.match(
      /<p class="([^"]*search-result-area[^"]*)">/,
    )?.[1];

    expect(titleClass).toContain("line-clamp-2");
    // Results sit side by side above 520px, so the title reserves two lines to
    // keep prices aligned; the single-column phone layout does not need to.
    expect(titleClass).toContain("[@media(min-width:521px)]:min-h-[2.7em]");
    expect(titleClass).not.toContain("whitespace-nowrap");
    expect(titleClass).not.toContain("text-ellipsis");
    expect(areaClass).toContain("line-clamp-2");
    expect(areaClass).not.toContain("whitespace-nowrap");
    expect(areaClass).not.toContain("text-ellipsis");
  });

  it("offers a way out of an empty result when filters are active", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: ["WIFI"], verified: false, sort: "newest" }}
        initialPage={1}
        initialResults={{ hostels: [], total: 0 }}
      />,
    );

    expect(markup).toContain("No hostels found in Lahore yet.");
    expect(markup).toContain("Your filters may be hiding matches");
    expect(markup).toMatch(/<button[^>]*>Clear filters<\/button>/);
  });

  it("does not suggest clearing filters when none are applied", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
        initialResults={{ hostels: [], total: 0 }}
      />,
    );

    expect(markup).toContain("No hostels found in Lahore yet.");
    expect(markup).not.toContain("Your filters may be hiding matches");
  });

  it("uses the standard card shape for the compact search form", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
      />,
    );
    const compactForm = markup.match(/<form class="search-compact-form[^"]*"/)?.[0];

    expect(compactForm).toContain("rounded-xl");
    expect(compactForm).not.toContain("rounded-full");
    expect(markup).toContain(
      '<span class="text-label leading-[1.25] font-bold text-ink">Where</span>',
    );
  });

  it("renders no listings until the browser loads them when there are no server results", () => {
    const markup = renderToStaticMarkup(
      <SearchPageClient
        accountUser={null}
        initialQuery=""
        initialCity="Lahore"
        initialNearby={false}
        initialNearbyCoordinates={null}
        initialMoveInDate=""
        initialCheckOut=""
        initialGuests={1}
        initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
        initialPage={1}
      />,
    );

    expect(markup).not.toContain("Green View Hostel");
  });
});

describe("SearchPageClient availability alert prompt", () => {
  it("does not offer student alert management to owners or admins", () => {
    for (const role of ["OWNER", "ADMIN"] as const) {
      const markup = renderToStaticMarkup(
        <SearchPageClient
          accountUser={{ role }}
          initialQuery=""
          initialCity="Lahore"
          initialNearby={false}
          initialNearbyCoordinates={null}
          initialMoveInDate=""
          initialCheckOut=""
          initialGuests={1}
          initialFilters={{
            gender: "",
            minPrice: "",
            maxPrice: "",
            amenities: [],
            verified: false,
            sort: "newest",
          }}
          initialPage={1}
        />,
      );

      expect(markup).not.toContain("Want to know when a matching hostel has space");
      expect(markup).not.toContain("Create availability alert");
    }
  });

  describe("saving a hostel from the results", () => {
    const results = {
      hostels: [
        { id: "h1", slug: "green-view", name: "Green View Hostel", city: "Lahore", area: "Gulberg", pricePerMonth: 12000, coverImage: null, images: [], rating: 4.5, reviewCount: 3 },
        { id: "h2", name: "No Slug Hostel", city: "Lahore", area: null, pricePerMonth: 9000, coverImage: null, images: [], rating: 0, reviewCount: 0 },
      ],
      total: 2,
    };

    function render(accountUser: Parameters<typeof SearchPageClient>[0]["accountUser"]) {
      return renderToStaticMarkup(
        <SearchPageClient
          accountUser={accountUser}
          initialQuery=""
          initialCity="Lahore"
          initialNearby={false}
          initialNearbyCoordinates={null}
          initialMoveInDate=""
          initialCheckOut=""
          initialGuests={1}
          initialFilters={{ gender: "", minPrice: "", maxPrice: "", amenities: [], verified: false, sort: "newest" }}
          initialPage={1}
          initialResults={results}
        />,
      );
    }

    it("never nests the save button inside the card link", () => {
      const markup = render({ role: "STUDENT" });
      const links = [...markup.matchAll(/<a[^>]*search-result-card[^>]*>.*?<\/a>/gs)].map((m) => m[0]);

      expect(links.length).toBe(2);
      for (const link of links) expect(link).not.toContain("<button");
    });

    it("lets a student save, but only once their saved list has loaded", () => {
      const markup = render({ role: "STUDENT" });

      expect(markup).toMatch(
        /<button[^>]*aria-label="Save Green View Hostel to Wishlists"[^>]*>/,
      );
      // The saved list is still loading on first render, so saving is held back.
      expect(markup).toMatch(
        /<button[^>]*disabled=""[^>]*aria-label="Save Green View Hostel to Wishlists"|<button[^>]*aria-label="Save Green View Hostel to Wishlists"[^>]*disabled=""/,
      );
    });

    it("asks a visitor to sign in instead of saving", () => {
      const markup = render(null);

      expect(markup).toContain('aria-label="Sign in to save Green View Hostel to Wishlists"');
    });

    it("shows no save control to owners and admins, who have no wishlist", () => {
      for (const role of ["OWNER", "ADMIN"] as const) {
        const markup = render({ role });
        expect(markup).not.toContain("to Wishlists");
      }
    });

    it("omits the heart for a result without a slug rather than guessing one", () => {
      const markup = render(null);

      expect(markup).not.toContain("No Slug Hostel to Wishlists");
      expect(markup.match(/to Wishlists/g)?.length).toBe(1);
    });
  });
});

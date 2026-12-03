import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  WishlistsPage,
  WishlistsPageContent,
} from "./WishlistsPage";

describe("WishlistsPage", () => {
  it("renders an accessible initial loading state", () => {
    const markup = renderToStaticMarkup(<WishlistsPage />);

    expect(markup).toContain("Loading saved hostels");
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-busy="true"');
  });

  it("renders an empty state that links back to Explore", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error={null}
        hasMore={false}
        hostels={[]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );

    expect(markup).toContain("No saved hostels yet");
    expect(markup).toContain('href="/"');
    expect(markup).toContain("Explore hostels");
  });

  it("exposes a retry action when loading saved hostels fails", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error="Saved-hostel service unavailable."
        hasMore={false}
        hostels={[]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Saved-hostel service unavailable.");
    expect(markup).toContain("border-danger");
    expect(markup).toContain("text-danger");
    expect(markup).not.toContain("#e7c9c4");
    expect(markup).not.toContain("#8c2822");
    expect(markup).toContain("Try again");
  });

  it("uses the semantic danger pattern for pagination errors", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error="More saved hostels could not be loaded."
        hasMore={false}
        hostels={[
          {
            id: "hostel-1",
            slug: "gulberg-student-stay",
            name: "Gulberg Student Stay",
            city: "Lahore",
            area: "Gulberg",
            pricePerMonth: 18_000,
            coverImage: null,
            images: [],
            rating: 4.5,
            reviewCount: 12,
          },
        ]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );

    expect(markup).toContain("border-danger");
    expect(markup).toContain("text-danger");
    expect(markup).not.toContain("#e7c9c4");
    expect(markup).not.toContain("#8c2822");
    expect(markup).toContain("Try again");
  });

  it("links saved hostel cards by slug and offers pagination", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error={null}
        hasMore
        hostels={[
          {
            id: "hostel-1",
            slug: "gulberg-student-stay",
            name: "Gulberg Student Stay",
            city: "Lahore",
            area: "Gulberg",
            pricePerMonth: 18_000,
            coverImage: null,
            images: [],
            rating: 4.5,
            reviewCount: 12,
          },
        ]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );

    expect(markup).toContain('href="/hostels/gulberg-student-stay"');
    expect(markup).toContain("Gulberg Student Stay");
    expect(markup).toContain("PKR 18,000");
    expect(markup).toContain("Show more");
  });

  it("uses Tailwind utilities for saved hostel card layout and image hover", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error={null}
        hasMore={false}
        hostels={[
          {
            id: "hostel-1",
            slug: "gulberg-student-stay",
            name: "Gulberg Student Stay",
            city: "Lahore",
            area: "Gulberg",
            pricePerMonth: 18_000,
            coverImage: "https://images.example.com/hostel.jpg",
            images: [],
            rating: 4.5,
            reviewCount: 12,
          },
        ]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );

    expect(markup).toContain(
      "grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))]",
    );
    expect(markup).toContain("hostel-card min-w-0 snap-start overflow-hidden rounded-xl");
    expect(markup).toContain("group-hover:brightness-[0.9]");
    expect(markup).toContain("object-cover");
  });

  it("lets saved-card names and areas wrap to two lines instead of truncating them", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error={null}
        hasMore={false}
        hostels={[
          {
            id: "hostel-1",
            slug: "airport-housing-society-co-ed-hostel",
            name: "Airport Housing Society Co-ed Hostel",
            city: "Rawalpindi",
            area: "Airport Housing Society",
            pricePerMonth: 6_250,
            coverImage: null,
            images: [],
            rating: 4,
            reviewCount: 2,
          },
        ]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );
    const titleClass = markup.match(
      /<h2 class="([^"]*)" id="wishlist-hostel-title-hostel-1"/,
    )?.[1];
    const areaClass = markup.match(
      /<span class="([^"]*hostel-card-area[^"]*)">/,
    )?.[1];
    const metaClass = markup.match(
      /<div class="([^"]*hostel-card-meta[^"]*)">/,
    )?.[1];

    expect(titleClass).toContain("line-clamp-2");
    // Cards sit side by side from 721px up, so the title reserves two lines to
    // keep prices aligned; the single-column phone layout does not need to.
    expect(titleClass).toContain("[@media(min-width:721px)]:min-h-[2.5em]");
    expect(titleClass).not.toContain("whitespace-nowrap");
    expect(titleClass).not.toContain("text-ellipsis");
    expect(areaClass).toContain("line-clamp-2");
    expect(areaClass).not.toContain("whitespace-nowrap");
    expect(areaClass).not.toContain("text-ellipsis");
    expect(metaClass).toContain("items-start");
    expect(metaClass).not.toContain("items-center");
  });

  it("uses the visible hostel title as the saved-card link name", () => {
    const markup = renderToStaticMarkup(
      <WishlistsPageContent
        error={null}
        hasMore={false}
        hostels={[
          {
            id: "hostel-1",
            slug: "gulberg-student-stay",
            name: "Gulberg Student Stay",
            city: "Lahore",
            area: "Gulberg",
            pricePerMonth: 18_000,
            coverImage: null,
            images: [],
            rating: 4.5,
            reviewCount: 12,
          },
        ]}
        isLoading={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        onRetry={() => {}}
      />,
    );
    const link = markup.match(
      /<a[^>]*href="\/hostels\/gulberg-student-stay"[^>]*>[\s\S]*?<\/a>/,
    )?.[0];

    // No explicit label: the link is named from its visible text, so the name
    // always contains what sighted users read (WCAG 2.5.3).
    expect(link).not.toContain("aria-labelledby");
    expect(link).toContain('id="wishlist-hostel-title-hostel-1"');
    expect(link).toContain("Gulberg Student Stay");
    expect(link).not.toContain(
      'aria-label="View details for Gulberg Student Stay"',
    );
  });

  describe("removing a saved hostel", () => {
    const hostel = {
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
    const base = {
      error: null,
      hasMore: false,
      hostels: [hostel],
      isLoading: false,
      isLoadingMore: false,
      onLoadMore: () => {},
      onRetry: () => {},
    };

    it("offers a named remove button that is not nested inside the card link", () => {
      const markup = renderToStaticMarkup(<WishlistsPageContent {...base} />);

      expect(markup).toContain('aria-label="Remove Green View Hostel from Wishlists"');
      expect(markup).toContain(">Remove</button>");
      const linkMarkup = /<a[^>]*>.*?<\/a>/s.exec(markup)?.[0] ?? "";
      expect(linkMarkup).not.toContain("<button");
    });

    it("shows a removed card with a way to save it again", () => {
      const markup = renderToStaticMarkup(
        <WishlistsPageContent {...base} removedSlugs={new Set(["green-view"])} />,
      );

      expect(markup).toContain("Removed from Wishlists");
      expect(markup).toContain('aria-label="Save Green View Hostel to Wishlists again"');
      expect(markup).toContain(">Save again</button>");
      expect(markup).toContain("opacity-70");
    });

    it("disables only the card being updated", () => {
      const markup = renderToStaticMarkup(
        <WishlistsPageContent {...base} pendingSlug="green-view" />,
      );

      expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>(?:<[^>]*>)*Updating…(?:<\/[^>]*>)*<\/button>/);
    });

    it("announces the outcome politely and surfaces failures as alerts", () => {
      const ok = renderToStaticMarkup(
        <WishlistsPageContent {...base} statusMessage="Green View Hostel removed from Wishlists." />,
      );
      const failed = renderToStaticMarkup(
        <WishlistsPageContent {...base} saveError="Could not update your saved hostels. Please try again." />,
      );

      expect(ok).toMatch(/role="status"[^>]*>Green View Hostel removed from Wishlists\./);
      expect(failed).toContain('role="alert"');
      expect(failed).toContain("Could not update your saved hostels.");
    });
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HostelRow, type HostelListing } from "./HostelRow";

const hostel: HostelListing = {
  id: "hostel-1",
  slug: "hostel-one",
  name: "Hostel One",
  city: "Lahore",
  area: "Gulberg",
  pricePerMonth: 15_000,
  coverImage: "https://images.example.com/hostel.jpg",
  images: [],
  rating: 4.5,
  reviewCount: 12,
};

function renderRow({
  accountRole = "STUDENT",
  savedSlugs = new Set<string>(),
  listing = hostel,
  seeAll,
}: {
  accountRole?: "STUDENT" | "OWNER" | "ADMIN" | null;
  savedSlugs?: ReadonlySet<string>;
  listing?: HostelListing;
  seeAll?: { href: string; count: number };
} = {}) {
  return renderToStaticMarkup(
    <HostelRow
      accountRole={accountRole}
      city="Lahore"
      favoriteError={null}
      favoriteStateReady
      hostels={[listing]}
      isAboveFold
      onFavoriteChange={vi.fn()}
      savedSlugs={savedSlugs}
      seeAll={seeAll}
    />,
  );
}

describe("HostelRow favorite action", () => {
  it("uses a distinct carousel region name and keeps listing link text as its name", () => {
    const markup = renderRow();
    const detailLink = markup.match(
      /<a[^>]*href="\/hostels\/hostel-1"[^>]*>[\s\S]*?<\/a>/,
    )?.[0];

    expect(markup).toContain('aria-label="Hostel listings in Lahore"');
    expect(detailLink).toContain("Hostel One");
    expect(detailLink).not.toContain('aria-label="View details for Hostel One"');
  });

  it("renders the favorite action as a sibling of the hostel detail link", () => {
    const markup = renderRow();
    const detailLinkEnd = markup.indexOf("</a>");
    const favoriteButton = markup.indexOf('class="hostel-favorite-button');

    expect(detailLinkEnd).toBeGreaterThan(-1);
    expect(favoriteButton).toBeGreaterThan(detailLinkEnd);
    expect(markup).toContain('href="/hostels/hostel-1"');
  });

  it("uses Tailwind utilities for the responsive carousel and brightness-only image hover", () => {
    const markup = renderRow();

    expect(markup).toContain(
      "auto-cols-[calc((100%_-_var(--k)*14px)/(var(--k)_+_0.1))]",
    );
    expect(markup).toContain("min-[1560px]:[--k:7]");
    expect(markup).toContain(
      "auto-cols-[calc(24.39%_-_11.71px)]",
    );
    expect(markup).toContain("auto-cols-[calc(50%_-_5px)]");
    expect(markup).toContain("[@media(max-width:720px)]:ml-[-20px]");
    expect(markup).toContain("[@media(max-width:720px)]:mr-[-20px]");
    expect(markup).toContain(
      "scroll-padding-inline:calc(4.545%_+_10.36px)",
    );
    expect(markup).toContain("[@media(max-width:720px)]:px-0");
    expect(markup).toContain(
      "pl-[calc(4.545%_+_12.18px)]",
    );
    expect(markup).toContain(
      "pr-[calc(4.545%_+_12.18px)]",
    );
    // Hover is a Motion transform (lift and image zoom), never a filter or a CSS scale.
    expect(markup).not.toContain("brightness");
    expect(markup).not.toContain("group-hover:scale-");
    expect(markup).toContain("hostel-card-photo object-cover");
    expect(markup).toContain("aria-pressed:text-brand-dark");
    expect(markup).toContain("disabled:opacity-60");
    expect(markup).toContain("focus-visible:outline-2!");
  });

  it("uses a 16px radius on the hostel card and its image", () => {
    const markup = renderRow();

    expect(markup).toContain(
      'class="hostel-card-link group block min-w-0 rounded-[16px]',
    );
    expect(markup).toContain(
      'class="hostel-card-image relative aspect-[1.05] overflow-hidden rounded-[16px]',
    );
  });

  it("lets hostel names and areas wrap to two lines at every width instead of truncating on desktop", () => {
    const markup = renderRow();
    const titleClass = markup.match(
      /<h3 class="([^"]*)" id="hostel-title-hostel-1"/,
    )?.[1];
    const areaClass = markup.match(
      /<span class="([^"]*hostel-card-area[^"]*)">/,
    )?.[1];
    const metaClass = markup.match(
      /<div class="([^"]*hostel-card-meta[^"]*)">/,
    )?.[1];

    expect(titleClass).toContain("line-clamp-2");
    expect(titleClass).toContain("min-h-[2.5em]");
    expect(titleClass).not.toContain("whitespace-nowrap");
    expect(titleClass).not.toContain("text-ellipsis");
    expect(areaClass).toContain("line-clamp-2");
    expect(areaClass).not.toContain("whitespace-nowrap");
    expect(areaClass).not.toContain("text-ellipsis");
    expect(metaClass).toContain("items-start");
    expect(metaClass).not.toContain("items-center");
  });

  it("renders a white outlined heart directly over the image corner", () => {
    const markup = renderRow();
    const favoriteButtonClass = markup.match(
      /class="([^"]*hostel-favorite-button[^"]*)"/,
    )?.[1];

    expect(markup).toContain("@container/hostel-card");
    expect(favoriteButtonClass).toContain("top-0");
    expect(favoriteButtonClass).toContain("right-0");
    expect(favoriteButtonClass).toContain(
      "size-[clamp(2.75rem,26cqw,3.25rem)]",
    );
    expect(favoriteButtonClass).toContain("bg-transparent");
    expect(favoriteButtonClass).toContain("text-white");
    expect(favoriteButtonClass).not.toContain("bg-white");
    expect(markup).toContain("drop-shadow-[0_1px_2px_rgb(0_0_0/85%)]");
    expect(markup).toContain("size-[clamp(1.25rem,12cqw,1.5rem)]");
    expect(markup).toContain('fill="black"');
    expect(markup).toContain('fill-opacity="0.5"');
    expect(markup).toContain('stroke="white"');
  });

  it("uses the guest heart treatment for authenticated unsaved hostels", () => {
    const markup = renderRow({ accountRole: "STUDENT" });

    expect(markup).toContain('fill="black"');
    expect(markup).toContain('fill-opacity="0.5"');
    expect(markup).toContain('stroke="white"');
    expect(markup).toContain('stroke-width="1.5"');
  });

  it("reflects the server-confirmed saved state", () => {
    const markup = renderRow({ savedSlugs: new Set(["hostel-one"]) });

    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-label="Remove Hostel One from Wishlists"');
    expect(markup).toContain('fill="currentColor"');
    expect(markup).toContain('fill-opacity="1"');
    expect(markup).toContain('stroke="currentColor"');
  });

  it("hides favorite actions for owner accounts", () => {
    const markup = renderRow({ accountRole: "OWNER" });

    expect(markup).not.toContain("hostel-favorite-button");
    expect(markup).not.toContain("LoginDialogTrigger");
  });
});

describe("HostelRow image loading", () => {
  const many = Array.from({ length: 10 }, (_, index) => ({
    ...hostel,
    id: `hostel-${index}`,
    slug: `hostel-${index}`,
    name: `Hostel ${index}`,
    coverImage: `https://images.example.com/${index}.jpg`,
  }));

  const renderMany = (isAboveFold: boolean) =>
    renderToStaticMarkup(
      <HostelRow
        accountRole="STUDENT"
        city="Lahore"
        favoriteError={null}
        favoriteStateReady
        hostels={many}
        isAboveFold={isAboveFold}
        onFavoriteChange={vi.fn()}
        savedSlugs={new Set()}
      />,
    );
  const cardImages = (markup: string) => markup.match(/<img[^>]*data-nimg="fill"[^>]*>/g) ?? [];
  const eager = (markup: string) => cardImages(markup).filter((tag) => !tag.includes('loading="lazy"'));

  it("loads only the first four cards of a visible row eagerly, the rest as the row scrolls", () => {
    const markup = renderMany(true);

    expect(cardImages(markup)).toHaveLength(10);
    expect(eager(markup)).toHaveLength(4);
    // Card photos are decorative (alt=""), so check position rather than alt text:
    // the eager images must be the first four in the row.
    const all: string[] = cardImages(markup);
    const eagerPositions = all.flatMap((tag, index) =>
      tag.includes('loading="lazy"') ? [] : [index],
    );
    expect(eagerPositions).toEqual([0, 1, 2, 3]);
    expect(all.every((tag) => tag.includes('alt=""'))).toBe(true);
  });

  it("loads nothing eagerly in a row below the fold", () => {
    expect(eager(renderMany(false))).toHaveLength(0);
  });
});

describe("HostelRow card details", () => {
  it("says what the price covers instead of a bare monthly number", () => {
    const markup = renderRow();

    expect(markup).toContain("From PKR 15,000");
    expect(markup).toContain("per bed / month");
  });

  it("shows who the hostel is for and whether it is verified", () => {
    const markup = renderRow({
      listing: { ...hostel, gender: "FEMALE", verified: true },
    });

    expect(markup).toContain("Women only");
    expect(markup).toContain("Verified");
    expect(renderRow({ listing: { ...hostel, gender: "MALE" } })).toContain("Men only");
    expect(renderRow({ listing: { ...hostel, gender: "MIXED" } })).toContain("All genders");
  });

  it("leaves the badges out when the listing carries neither", () => {
    const markup = renderRow();

    expect(markup).not.toContain("Women only");
    expect(markup).not.toContain("Men only");
    expect(markup).not.toContain("All genders");
    expect(markup).not.toContain("Verified");
  });
});

describe("HostelRow carousel arrows", () => {
  function arrow(markup: string, direction: "left" | "right") {
    const tag = markup.match(
      new RegExp(`<button[^>]*aria-label="Scroll Lahore listings ${direction}"[^>]*>`),
    );
    return tag?.[0] ?? "";
  }

  it("starts with the left arrow unavailable, because the row begins at its first card", () => {
    const markup = renderRow();

    expect(arrow(markup, "left")).toContain('aria-disabled="true"');
    expect(arrow(markup, "right")).toContain('aria-disabled="false"');
  });
});

describe("HostelRow show-all link", () => {
  it("offers the city's full list with its size, when the row shows only some of it", () => {
    const markup = renderRow({ seeAll: { href: "/hostels-in/lahore", count: 42 } });

    expect(markup).toContain('href="/hostels-in/lahore"');
    expect(markup).toContain("Show all 42");
    expect(markup).toContain('aria-label="Show all 42 hostels in Lahore"');
  });

  it("offers nothing extra when there is no city page to go to", () => {
    expect(renderRow()).not.toContain("Show all");
  });
});

describe("HostelRow city heading", () => {
  it("grows from the phone size to the headline size once the page has room, so rows read as sections", () => {
    const markup = renderRow();

    expect(markup).toContain("text-title");
    expect(markup).toContain("[@media(min-width:721px)]:text-headline");
  });
});

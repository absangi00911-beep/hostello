"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { BrowseHeader, type Category } from "./BrowseHeader";
import { BrowseCategoryNav } from "./BrowseCategoryNav";
import { HostelSearchBar } from "./HostelSearchBar";
import type { HostelSearchFilters } from "./HostelSearchBar";
import { HostelRow, type HostelListing } from "./HostelRow";
import {
  INITIAL_HOME_CATEGORY,
  type HomeCityPage,
  homeCategoryHref,
  isHostelSearchResponse,
  parseHomeCategory,
} from "./home-listings";
import { MobileTabNavigation } from "@/components/layout/MobileTabNavigation";
import { readErrorMessage, useSavedHostels } from "./useSavedHostels";
import { isLoadedResultsCurrent, type LoadedResults } from "@/lib/loaded-results";
import { NEARBY_COORDINATES_SESSION_KEY } from "@/lib/nearby-search";
import { HostelHomeSkeleton } from "./HostelCardSkeleton";
import { Spinner } from "@/components/ui/Spinner";

export { fetchSavedHostelSlugs } from "./useSavedHostels";

const NO_CITY_PAGES: readonly HomeCityPage[] = [];

// What each tab shows, for the loading and empty messages.
const CATEGORY_SUBJECT: Record<Category, string> = {
  all: "all hostels",
  women: "women-only hostels",
  "top-rated": "top rated hostels",
  budget: "hostels under PKR 20k",
};

export default function ProductHome({
  accountUser,
  cityLinks,
  cityPages = NO_CITY_PAGES,
  initialCategory = INITIAL_HOME_CATEGORY,
  initialHostels = null,
}: {
  accountUser: BrowseAccountUser | null;
  /** Server-rendered, crawlable links to the city pages. */
  cityLinks?: ReactNode;
  /** Each city's own page, so a row can offer the city's full list. */
  cityPages?: readonly HomeCityPage[];
  /** The tab the server-rendered listings belong to (the address's `?category=`). */
  initialCategory?: Category;
  /** Server-rendered listings for that tab, or null to load them in the browser. */
  initialHostels?: HostelListing[] | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const showsStudentNavigation =
    !accountUser ||
    accountUser.role === "STUDENT";
  // The selected tab is part of the address, so a link to "Women-only" opens that tab, a reload
  // keeps it, and Back from a hostel returns to it.
  const category = parseHomeCategory(searchParams.get("category"));
  const [hostels, setHostels] = useState<HostelListing[]>(initialHostels ?? []);
  const [isLoading, setIsLoading] = useState(
    initialHostels === null || initialCategory !== category,
  );
  const [searchError, setSearchError] = useState<string | null>(null);
  const {
    savedSlugs,
    favoriteStateReady,
    favoriteError,
    updateFavorite,
    reloadFavorites,
  } = useSavedHostels(accountUser?.role);
  const [searchReload, setSearchReload] = useState(0);
  // City rows fade in and out, and the rows below glide, as a new category's cities arrive.
  const [rowsRef] = useAutoAnimate<HTMLDivElement>({ duration: 250 });
  // Which tab (and retry count) the listings on screen answer. A ref that the skip below
  // never changes, so React's development double-run of effects behaves like production.
  const loadedRef = useRef<LoadedResults>(
    initialHostels ? { key: initialCategory, reload: 0 } : null,
  );

  useEffect(() => {
    if (isLoadedResultsCurrent(loadedRef.current, category, searchReload)) return;

    const controller = new AbortController();

    async function loadHostels() {
      setIsLoading(true);
      setSearchError(null);

      try {
        const response = await fetch(`/api/home-hostels?category=${category}`, {
          signal: controller.signal,
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          loadedRef.current = null;
          setHostels([]);
          setSearchError(
            readErrorMessage(result) ?? "Unable to load hostels. Please try again.",
          );
          return;
        }
        if (!isHostelSearchResponse(result)) {
          loadedRef.current = null;
          setHostels([]);
          setSearchError("Unable to load hostels. Please try again.");
          return;
        }

        loadedRef.current = { key: category, reload: searchReload };
        setHostels(result.data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        loadedRef.current = null;
        setHostels([]);
        setSearchError("Unable to load hostels. Please try again.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadHostels();
    return () => controller.abort();
  }, [category, searchReload]);

  function selectCategory(next: Category) {
    if (next === category) return;
    // replaceState keeps one history entry per page, and in the App Router it updates
    // useSearchParams without asking the server for the page again.
    window.history.replaceState(null, "", homeCategoryHref(pathname, next));
  }

  function openSearch({
    destination,
    area,
    moveInDate,
    guests,
    nearby,
  }: HostelSearchFilters): boolean {
    const params = new URLSearchParams();
    if (nearby) {
      try {
        window.sessionStorage.setItem(
          NEARBY_COORDINATES_SESSION_KEY,
          JSON.stringify(nearby),
        );
      } catch {
        return false;
      }
      params.set("nearby", "true");
    } else {
      try {
        window.sessionStorage.removeItem(NEARBY_COORDINATES_SESSION_KEY);
      } catch {
        // A stale nearby coordinate is ignored unless the URL requests nearby search.
      }
      if (destination) params.set("city", destination);
      if (destination && area) params.set("area", area);
    }
    if (moveInDate) {
      params.set("moveInDate", moveInDate);
      params.set("guests", String(guests));
    }
    const query = params.toString();
    router.push(`/search${query ? `?${query}` : ""}`);
    return true;
  }

  const cityPageByName = new Map(
    cityPages.map((page) => [page.name.trim().toLowerCase(), page] as const),
  );
  const hostelsByCity = new Map<string, HostelListing[]>();
  for (const hostel of hostels) {
    const cityHostels = hostelsByCity.get(hostel.city) ?? [];
    cityHostels.push(hostel);
    hostelsByCity.set(hostel.city, cityHostels);
  }

  return (
    <div
      className="browse-home flex-1 bg-white text-ink"
      data-account-role={accountUser?.role ?? "GUEST"}
    >
      <BrowseHeader
        accountUser={accountUser}
        category={category}
        onSelectCategory={selectCategory}
      />

      <main id="main-content">
        <h1 className="sr-only">
          Hostels and student stays across Pakistan
        </h1>

        <HostelSearchBar
          destinationSuggestions={[...hostelsByCity.keys()]}
          onSearch={openSearch}
        />
        <div className="browse-shell mx-auto w-[min(1920px,calc(100%-var(--page-gutter-total)))] [@media(max-width:960px)]:w-[min(calc(100%-var(--page-gutter-tablet)),1344px)] [@media(max-width:720px)]:w-[min(calc(100%-var(--page-gutter-mobile)),600px)]! [@media(max-width:420px)]:w-[calc(100%-var(--page-gutter-mobile))]">
          {showsStudentNavigation && (
            <BrowseCategoryNav
              category={category}
              className="hidden [@media(max-width:720px)]:flex"
              onSelectCategory={selectCategory}
              variant="mobile"
            />
          )}

          <section
            className={`pt-3 pb-[72px] [@media(max-width:720px)]:pt-0 ${
              showsStudentNavigation
                ? "[@media(max-width:720px)]:pb-[calc(92px+env(safe-area-inset-bottom))]"
                : ""
            }`}
            aria-label="Hostel listings"
          >
            {isLoading && hostels.length === 0 && <HostelHomeSkeleton />}
            {searchError && (
              <div className="m-0 py-8 text-body text-muted" role="alert">
                <p className="m-0">{searchError}</p>
                <button
                  className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 font-semibold text-ink"
                  onClick={() => setSearchReload((current) => current + 1)}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}
            {favoriteError && accountUser?.role === "STUDENT" && (
              <p className="mt-2 mb-0 text-label leading-[1.4] text-danger" role="alert">
                {favoriteError}{" "}
                <button
                  className="cursor-pointer border-0 bg-transparent p-0 font-bold underline underline-offset-[2px]"
                  onClick={reloadFavorites}
                  type="button"
                >
                  Try again
                </button>
              </p>
            )}
            {!isLoading && !searchError && hostelsByCity.size === 0 && (
              <div className="py-8 text-body text-muted">
                <p className="m-0" role="status">
                  {category === INITIAL_HOME_CATEGORY
                    ? "No active hostel listings yet."
                    : `No ${CATEGORY_SUBJECT[category]} right now.`}
                </p>
                {category !== INITIAL_HOME_CATEGORY && (
                  <button
                    className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 font-semibold text-ink"
                    onClick={() => selectCategory(INITIAL_HOME_CATEGORY)}
                    type="button"
                  >
                    Show all hostels
                  </button>
                )}
              </div>
            )}
            {/* Room for the loading line is always set aside (the section's top padding is
                smaller by the same amount), so the rows do not jump when it appears. */}
            <div className="mb-[9px] min-h-[18px] [@media(max-width:720px)]:mb-0">
              {isLoading && hostels.length > 0 && (
                <p
                  className="delayed-fade-in m-0 flex items-center gap-2 text-label leading-[18px] text-muted"
                  role="status"
                >
                  <Spinner size="sm" />
                  {`Loading ${CATEGORY_SUBJECT[category]}…`}
                </p>
              )}
            </div>
            {/* While a new category loads, the rows already on screen stay put, faded and
                unusable (they answer the old tab), and then reflow into the new ones. */}
            <div
              aria-busy={isLoading}
              className={`transition-opacity duration-200 ${isLoading ? "opacity-60" : ""}`}
              inert={isLoading}
              ref={rowsRef}
            >
              {!searchError &&
                Array.from(hostelsByCity, ([city, cityHostels], index) => {
                  // The city's own page lists every hostel, not the first few and not a tab's
                  // subset, so it is offered on the first tab and only when there is more to see.
                  const cityPage =
                    category === INITIAL_HOME_CATEGORY
                      ? cityPageByName.get(city.trim().toLowerCase())
                      : undefined;
                  return (
                    <HostelRow
                      accountRole={accountUser?.role ?? null}
                      city={city}
                      favoriteError={favoriteError}
                      favoriteStateReady={favoriteStateReady}
                      hostels={cityHostels}
                      isAboveFold={index < 2}
                      key={city}
                      onFavoriteChange={updateFavorite}
                      savedSlugs={savedSlugs}
                      seeAll={
                        cityPage && cityPage.hostelCount > cityHostels.length
                          ? { href: cityPage.href, count: cityPage.hostelCount }
                          : undefined
                      }
                    />
                  );
                })}
            </div>
          </section>
          {cityLinks}
        </div>
      </main>
      {showsStudentNavigation && (
        <MobileTabNavigation
          activeTab="explore"
          role={accountUser?.role ?? null}
        />
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { useRouter } from "next/navigation";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { BrowseHeader, type Category } from "./BrowseHeader";
import { BrowseCategoryNav } from "./BrowseCategoryNav";
import { HostelSearchBar } from "./HostelSearchBar";
import type { HostelSearchFilters } from "./HostelSearchBar";
import { HostelRow, type HostelListing } from "./HostelRow";
import { INITIAL_HOME_CATEGORY, isHostelSearchResponse } from "./home-listings";
import { MobileTabNavigation } from "@/components/layout/MobileTabNavigation";
import { readErrorMessage, useSavedHostels } from "./useSavedHostels";
import { isLoadedResultsCurrent, type LoadedResults } from "@/lib/loaded-results";
import { NEARBY_COORDINATES_SESSION_KEY } from "@/lib/nearby-search";
import { HostelHomeSkeleton } from "./HostelCardSkeleton";

export { fetchSavedHostelSlugs } from "./useSavedHostels";

export default function ProductHome({
  accountUser,
  cityLinks,
  initialHostels = null,
}: {
  accountUser: BrowseAccountUser | null;
  /** Server-rendered, crawlable links to the city pages. */
  cityLinks?: ReactNode;
  /** Server-rendered listings for the opening tab, or null to load them in the browser. */
  initialHostels?: HostelListing[] | null;
}) {
  const router = useRouter();
  const showsStudentNavigation =
    !accountUser ||
    accountUser.role === "STUDENT";
  const [category, setCategory] = useState<Category>(INITIAL_HOME_CATEGORY);
  const [hostels, setHostels] = useState<HostelListing[]>(initialHostels ?? []);
  const [isLoading, setIsLoading] = useState(initialHostels === null);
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
    initialHostels ? { key: INITIAL_HOME_CATEGORY, reload: 0 } : null,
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
        onSelectCategory={setCategory}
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
              onSelectCategory={setCategory}
              variant="mobile"
            />
          )}

          <section
            className={`pt-[39px] pb-[72px] [@media(max-width:720px)]:pt-[18px] ${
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
              <p className="m-0 py-8 text-body text-muted" role="status">
                No active hostel listings yet.
              </p>
            )}
            {/* While a new category loads, the rows already on screen stay put, slightly
                faded, and then reflow into the new ones instead of vanishing. */}
            <div
              aria-busy={isLoading}
              className={`transition-opacity duration-200 ${isLoading ? "opacity-60" : ""}`}
              ref={rowsRef}
            >
              {!searchError &&
                Array.from(hostelsByCity, ([city, cityHostels], index) => (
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
                  />
                ))}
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

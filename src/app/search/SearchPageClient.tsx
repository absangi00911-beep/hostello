"use client";

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "@/components/icons/HostelloIcons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AMENITIES, SORT_OPTIONS } from "@hostello/shared";
import {
  BrowseAccountActions,
} from "@/components/auth/BrowseAccountActions";
import { HostelloBrand } from "@/components/brand/HostelloBrand";
import { MobileTabNavigation } from "@/components/layout/MobileTabNavigation";
import { ScrollAwareSurface } from "@/components/layout/ScrollAwareSurface";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { hostelCardImageClassName } from "@/components/hostel-card-styles";
import { HostelCardImage } from "@/components/HostelCardImage";
import { HostelFavoriteControl } from "@/components/home/HostelRow";
import { useSavedHostels } from "@/components/home/useSavedHostels";
import { NEARBY_COORDINATES_SESSION_KEY, type NearbyCoordinates } from "@/lib/nearby-search";
import { buildSearchAvailabilityAlertHref } from "@/lib/availability-alert-links";
import {
  PAGE_SIZE,
  readNearbyCoordinates,
  type HostelSearchInitialResults,
  type HostelSearchResult,
} from "./load-hostel-search";
import {
  buildSearchParams,
  type HostelSearchSort,
} from "./search-params";
import { useHostelSearch } from "./useHostelSearch";
import { trackOnce } from "@/lib/analytics/client";
import { getScrollBehavior } from "@/lib/scroll-behavior";

export function getPaginationPages(currentPage: number, pageCount: number): number[] {
  if (pageCount <= 5) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const start = Math.min(
    Math.max(1, currentPage - 2),
    Math.max(1, pageCount - 4),
  );
  return Array.from({ length: 5 }, (_, index) => start + index);
}

/**
 * Decorative placeholder only: there is no map library or geocoded results yet, so it
 * must not imply real locations (no street names, no per-hostel pins).
 */
function MapPreview({ city }: { city: string }) {
  return (
    <aside
      aria-label="Map (coming soon)"
      className="search-map-preview sticky top-[164px] min-h-[min(720px,calc(100svh-190px))] isolate overflow-hidden rounded-xl border border-line bg-surface-muted [@media(max-width:780px)]:hidden"
      role="region"
    >
      <div
        aria-hidden="true"
        className="search-map-art absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_75%_22%,#d2e3bf_0_11%,transparent_11.5%),radial-gradient(ellipse_at_24%_72%,#d3e2c4_0_13%,transparent_13.5%),linear-gradient(135deg,#f1f0df_0%,#e6eddb_52%,#e7eadb_100%)]"
      >
        <svg
          className="search-map-streets absolute inset-[-7%_-14%] h-[115%] w-[128%] [stroke-linecap:round] [stroke-width:11] [stroke:#fff]"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 640 860"
        >
          <path d="M-30 170 205 75l180 40 310-140M-20 440l190-80 210 45 280-150M-50 730l250-140 190 35 270-190M115-30l30 220-65 155 110 190-70 350M390-40l-25 210 95 185-30 200 95 320M570-20l-75 180 65 175-40 220 65 250" />
          <path
            className="[stroke:#d3d9cd] [stroke-width:2]"
            d="m-20 290 160 55 95-115 150 55 125-95 165 40M-40 610l185-65 125 90 125-55 145 65 135-70M275-20l-25 185 70 145-60 210 80 165-15 175"
          />
        </svg>
      </div>
      <span className="search-map-label absolute top-4 left-4 z-[2] rounded-full border border-[rgb(15_23_42_/_8%)] bg-white/[0.92] px-3 py-2 text-meta font-semibold text-ink shadow-[0_2px_8px_rgb(15_23_42_/_10%)]">
        {city || "Pakistan"} · Map view coming soon
      </span>
      <div className="search-map-attribution absolute right-0 bottom-0 left-0 bg-white/[0.82] px-[11px] py-[7px] text-right text-meta text-muted">
        Interactive map not available yet
      </div>
    </aside>
  );
}

function formatShortDate(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function ResultsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="search-result-grid grid grid-cols-2 gap-x-[18px] gap-y-6 [@media(max-width:520px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:520px)]:gap-y-[22px]"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index}>
          <div className="aspect-[1.28] motion-safe:animate-pulse rounded-xl bg-surface-muted [@media(max-width:520px)]:aspect-[1.35]" />
          <div className="mt-3 h-4 w-3/5 motion-safe:animate-pulse rounded-md bg-surface-muted" />
          <div className="mt-2 h-3 w-2/5 motion-safe:animate-pulse rounded-md bg-surface-muted" />
          <div className="mt-3 h-4 w-1/3 motion-safe:animate-pulse rounded-md bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}

function HostelCard({
  hostel,
  isFirst,
  priority,
  accountRole,
  isSaved,
  favoriteStateReady,
  favoriteError,
  onFavoriteChange,
}: {
  hostel: HostelSearchResult;
  isFirst: boolean;
  priority: boolean;
  accountRole: BrowseAccountUser["role"] | null;
  isSaved: boolean;
  favoriteStateReady: boolean;
  favoriteError: string | null;
  onFavoriteChange: (slug: string, saved: boolean) => void;
}) {
  const image = hostel.coverImage || hostel.images[0];

  return (
    <div className="hostel-card @container/hostel-card relative min-w-0">
      <Link
        aria-labelledby={`search-hostel-title-${hostel.id}`}
        className="search-result-card hostel-card-link group block min-w-0 rounded-xl text-inherit"
        href={`/hostels/${hostel.id}`}
      >
        <div className="search-result-image relative aspect-[1.28] overflow-hidden rounded-xl bg-surface-muted [@media(max-width:520px)]:aspect-[1.35]">
          <HostelCardImage
            alt={hostel.name}
            className={hostelCardImageClassName}
            fetchPriority={isFirst ? "high" : "auto"}
            loading={priority ? "eager" : "lazy"}
            sizes="(max-width: 720px) 90vw, (max-width: 1100px) 35vw, 25vw"
            src={image}
          />
        </div>
        <div className="search-result-details pt-[9px]">
          <div className="search-result-title-row flex items-baseline justify-between gap-2">
            <h2
              className="m-0 overflow-hidden text-label font-semibold leading-[1.35] tracking-[-0.01em] line-clamp-2 [@media(min-width:521px)]:min-h-[2.7em] [@media(max-width:520px)]:text-body"
              id={`search-hostel-title-${hostel.id}`}
              title={hostel.name}
            >
              {hostel.name}
            </h2>
            <span
              aria-label={
                hostel.reviewCount > 0
                  ? `Rated ${hostel.rating.toFixed(1)} out of 5`
                  : "No ratings yet"
              }
              className="search-result-rating inline-flex shrink-0 items-center gap-1 text-meta font-semibold text-ink [@media(max-width:520px)]:text-label"
              role="img"
            >
              {hostel.reviewCount > 0 ? (
                <>
                  <Star
                    aria-hidden="true"
                    className="text-[#a66a18]"
                    fill="currentColor"
                    size={14}
                  />
                  {hostel.rating.toFixed(1)}
                </>
              ) : (
                "New"
              )}
            </span>
          </div>
          <p className="search-result-area mt-[3px] mb-0 overflow-hidden text-meta text-muted line-clamp-2 [@media(max-width:520px)]:text-label">
            {hostel.area ? `${hostel.area}, ${hostel.city}` : hostel.city}
          </p>
          <p className="search-result-price mt-2 mb-0 text-label [@media(max-width:520px)]:text-body">
            <strong className="font-bold text-ink">
              PKR {hostel.pricePerMonth.toLocaleString("en-PK")}
            </strong>
            <span className="text-muted"> / month</span>
          </p>
        </div>
      </Link>
      {hostel.slug ? (
        <HostelFavoriteControl
          accountRole={accountRole}
          favoriteError={favoriteError}
          favoriteStateReady={favoriteStateReady}
          hostel={{ slug: hostel.slug, name: hostel.name }}
          isSaved={isSaved}
          onFavoriteChange={onFavoriteChange}
        />
      ) : null}
    </div>
  );
}

export default function SearchPageClient({
  accountUser,
  initialQuery,
  initialCity,
  initialNearby,
  initialNearbyCoordinates,
  initialMoveInDate,
  initialCheckOut,
  initialGuests,
  initialFilters,
  initialPage,
  initialResults = null,
}: {
  accountUser: BrowseAccountUser | null;
  initialQuery: string;
  initialCity: string;
  initialNearby: boolean;
  initialNearbyCoordinates: NearbyCoordinates | null;
  initialMoveInDate: string;
  initialCheckOut: string;
  initialGuests: number;
  initialFilters: {
    gender: "" | "MALE" | "FEMALE" | "MIXED";
    minPrice: string;
    maxPrice: string;
    amenities: string[];
    verified: boolean;
    sort: HostelSearchSort;
  };
  initialPage: number;
  /** Server-rendered results for the first search, or null to load them in the browser. */
  initialResults?: HostelSearchInitialResults | null;
}) {
  const router = useRouter();
  const [appliedQuery] = useState(initialQuery);
  const [destination, setDestination] = useState(
    initialNearby ? "Nearby" : initialCity,
  );
  const [isNearby, setIsNearby] = useState(initialNearby);
  const [appliedCity, setAppliedCity] = useState(initialCity);
  const [appliedNearby, setAppliedNearby] = useState(initialNearby);
  const [alertNearbyCoordinates, setAlertNearbyCoordinates] =
    useState<NearbyCoordinates | null>(null);
  const [alertNearbyCoordinatesLoaded, setAlertNearbyCoordinatesLoaded] =
    useState(false);
  const [moveInDate, setMoveInDate] = useState(initialMoveInDate);
  const [appliedMoveInDate, setAppliedMoveInDate] = useState(initialMoveInDate);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOut);
  const [appliedCheckOutDate, setAppliedCheckOutDate] = useState(initialCheckOut);
  const [guests, setGuests] = useState(String(initialGuests));
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const summaryButtonRef = useRef<HTMLButtonElement>(null);
  const destinationInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const summaryButton = summaryButtonRef.current;
    destinationInputRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileSearchOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      summaryButton?.focus();
    };
  }, [mobileSearchOpen]);
  const [appliedGuests, setAppliedGuests] = useState(String(initialGuests));
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [page, setPage] = useState(initialPage);
  const saved = useSavedHostels(accountUser?.role);
  const { hostels, totalHostels, isLoading, searchError, retry } = useHostelSearch(
    {
      query: appliedQuery,
      city: appliedCity,
      moveInDate: appliedMoveInDate,
      checkOutDate: appliedCheckOutDate,
      guests: appliedGuests,
      nearby: appliedNearby,
      filters: appliedFilters,
      page,
      initialNearbyCoordinates,
    },
    initialResults,
  );
  // One funnel event per distinct search, once its results are on screen. Turning the page
  // is not a new search, so the page number is not part of the key.
  useEffect(() => {
    if (isLoading || searchError) return;
    trackOnce(
      "search_performed",
      JSON.stringify([appliedQuery, appliedCity, appliedNearby, appliedMoveInDate, appliedCheckOutDate, appliedFilters]),
      {
        city: appliedCity.slice(0, 60) || undefined,
        nearby: appliedNearby,
        hasDates: Boolean(appliedMoveInDate),
        resultCount: totalHostels,
      },
    );
  }, [
    isLoading,
    searchError,
    totalHostels,
    appliedQuery,
    appliedCity,
    appliedNearby,
    appliedMoveInDate,
    appliedCheckOutDate,
    appliedFilters,
  ]);
  const pageCount = Math.max(1, Math.ceil(totalHostels / PAGE_SIZE));
  const availabilityAlertHref = buildSearchAvailabilityAlertHref({
    q: appliedQuery,
    city: appliedCity,
    gender: appliedFilters.gender || undefined,
    minPrice: appliedFilters.minPrice
      ? Number(appliedFilters.minPrice)
      : undefined,
    maxPrice: appliedFilters.maxPrice
      ? Number(appliedFilters.maxPrice)
      : undefined,
    amenities: appliedFilters.amenities,
    verified: appliedFilters.verified,
    ...(appliedNearby && alertNearbyCoordinates
      ? { nearby: alertNearbyCoordinates }
      : {}),
    checkIn: appliedMoveInDate || undefined,
    checkOut: appliedCheckOutDate || undefined,
    guests: Number(appliedGuests),
  });

  useEffect(() => {
    if (!appliedNearby) {
      setAlertNearbyCoordinates(null);
      setAlertNearbyCoordinatesLoaded(true);
      return;
    }

    setAlertNearbyCoordinatesLoaded(false);
    try {
      setAlertNearbyCoordinates(
        readNearbyCoordinates(initialNearbyCoordinates),
      );
    } catch {
      setAlertNearbyCoordinates(null);
    } finally {
      setAlertNearbyCoordinatesLoaded(true);
    }
  }, [appliedNearby, initialNearbyCoordinates]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkOutDate && (!moveInDate || checkOutDate <= moveInDate)) {
      setFilterError("Choose a check-in and a later check-out date.");
      return;
    }
    setMobileSearchOpen(false);
    const trimmedDestination = destination.trim();
    const useNearby =
      isNearby && trimmedDestination.toLocaleLowerCase() === "nearby";
    setPage(1);
    setAppliedCity(useNearby ? "" : trimmedDestination);
    setAppliedNearby(useNearby);
    setAppliedMoveInDate(moveInDate);
    setAppliedCheckOutDate(checkOutDate);
    setAppliedGuests(guests);
    setIsNearby(useNearby);

    const params = buildSearchParams({
      q: appliedQuery,
      city: useNearby ? undefined : trimmedDestination,
      moveInDate: moveInDate || undefined,
      checkOut: checkOutDate || undefined,
      guests: Number(guests),
      gender: appliedFilters.gender || undefined,
      minPrice: appliedFilters.minPrice
        ? Number(appliedFilters.minPrice)
        : undefined,
      maxPrice: appliedFilters.maxPrice
        ? Number(appliedFilters.maxPrice)
        : undefined,
      amenities: appliedFilters.amenities,
      verified: appliedFilters.verified,
      sort: appliedFilters.sort,
      page: 1,
      limit: PAGE_SIZE,
    });
    if (useNearby) params.set("nearby", "true");
    const query = params.toString();
    router.replace(`/search${query ? `?${query}` : ""}`, { scroll: false });

    if (!useNearby) {
      try {
        window.sessionStorage.removeItem(NEARBY_COORDINATES_SESSION_KEY);
      } catch {
        console.warn("Could not clear nearby search coordinates from this tab.");
      }
    }
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minPrice = filters.minPrice.trim();
    const maxPrice = filters.maxPrice.trim();
    if (
      (minPrice && (!/^\d{1,8}$/.test(minPrice) || Number(minPrice) < 0)) ||
      (maxPrice && (!/^\d{1,8}$/.test(maxPrice) || Number(maxPrice) < 0)) ||
      (minPrice && maxPrice && Number(minPrice) > Number(maxPrice))
    ) {
      setFilterError("Enter a valid monthly price range.");
      return;
    }

    setFilterError(null);
    setPage(1);
    setAppliedFilters({
      ...filters,
      minPrice,
      maxPrice,
    });
    const params = buildSearchParams({
      q: appliedQuery,
      city: appliedCity,
      moveInDate: appliedMoveInDate || undefined,
      checkOut: appliedCheckOutDate || undefined,
      guests: Number(appliedGuests),
      gender: filters.gender || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      amenities: filters.amenities,
      verified: filters.verified,
      sort: filters.sort,
      page: 1,
      limit: PAGE_SIZE,
    });
    if (appliedNearby) params.set("nearby", "true");
    const query = params.toString();
    router.replace(`/search${query ? `?${query}` : ""}`, { scroll: false });
  }

  function removeAppliedFilter(filterId: string) {
    const next = {
      ...appliedFilters,
      gender: filterId === "gender" ? "" as const : appliedFilters.gender,
      minPrice: filterId === "price" ? "" : appliedFilters.minPrice,
      maxPrice: filterId === "price" ? "" : appliedFilters.maxPrice,
      amenities: filterId.startsWith("amenity:")
        ? appliedFilters.amenities.filter(
            (amenity) => amenity !== filterId.slice("amenity:".length),
          )
        : appliedFilters.amenities,
    };
    setFilters(next);
    setAppliedFilters(next);
    setPage(1);
    const params = buildSearchParams({
      q: appliedQuery,
      city: appliedCity,
      moveInDate: appliedMoveInDate || undefined,
      checkOut: appliedCheckOutDate || undefined,
      guests: Number(appliedGuests),
      gender: next.gender || undefined,
      minPrice: next.minPrice ? Number(next.minPrice) : undefined,
      maxPrice: next.maxPrice ? Number(next.maxPrice) : undefined,
      amenities: next.amenities,
      verified: next.verified,
      sort: next.sort,
      page: 1,
      limit: PAGE_SIZE,
    });
    if (appliedNearby) params.set("nearby", "true");
    const query = params.toString();
    router.replace(`/search${query ? `?${query}` : ""}`, { scroll: false });
  }

  function clearFilters() {
    const reset = {
      gender: "" as const,
      minPrice: "",
      maxPrice: "",
      amenities: [],
      verified: false,
      sort: "newest" as const,
    };
    setFilters(reset);
    setAppliedFilters(reset);
    setFilterError(null);
    setPage(1);
    const params = buildSearchParams({
      q: appliedQuery,
      city: appliedCity,
      moveInDate: appliedMoveInDate || undefined,
      checkOut: appliedCheckOutDate || undefined,
      guests: Number(appliedGuests),
      page: 1,
      limit: PAGE_SIZE,
    });
    if (appliedNearby) params.set("nearby", "true");
    const query = params.toString();
    router.replace(`/search${query ? `?${query}` : ""}`, { scroll: false });
  }

  function selectPage(nextPage: number) {
    const next = Math.min(pageCount, Math.max(1, nextPage));
    setPage(next);
    const params = buildSearchParams({
      q: appliedQuery,
      city: appliedCity,
      moveInDate: appliedMoveInDate || undefined,
      checkOut: appliedCheckOutDate || undefined,
      guests: Number(appliedGuests),
      gender: appliedFilters.gender || undefined,
      minPrice: appliedFilters.minPrice
        ? Number(appliedFilters.minPrice)
        : undefined,
      maxPrice: appliedFilters.maxPrice
        ? Number(appliedFilters.maxPrice)
        : undefined,
      amenities: appliedFilters.amenities,
      verified: appliedFilters.verified,
      sort: appliedFilters.sort,
      page: next,
      limit: PAGE_SIZE,
    });
    if (appliedNearby) params.set("nearby", "true");
    const query = params.toString();
    router.replace(`/search${query ? `?${query}` : ""}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  }

  const pageTitle = appliedNearby
    ? "Hostels near you"
    : appliedCity
    ? `Hostels in ${appliedCity}`
    : "Hostels across Pakistan";
  const activeFilterTags = [
    ...(appliedFilters.gender
      ? [{
          id: "gender",
          label: appliedFilters.gender === "FEMALE"
            ? "Women only"
            : appliedFilters.gender === "MALE"
              ? "Men only"
              : "All genders accepted",
        }]
      : []),
    ...(appliedFilters.minPrice || appliedFilters.maxPrice
      ? [{
          id: "price",
          label: `PKR ${appliedFilters.minPrice || "0"}–${appliedFilters.maxPrice || "no maximum"}`,
        }]
      : []),
    ...appliedFilters.amenities.map((amenityId) => ({
      id: `amenity:${amenityId}`,
      label: AMENITIES.find((amenity) => amenity.id === amenityId)?.label ?? amenityId,
    })),
  ];

  const summaryWhere = appliedNearby ? "Nearby" : appliedCity || "Any city";
  const summaryStart = formatShortDate(appliedMoveInDate);
  const summaryEnd = formatShortDate(appliedCheckOutDate);
  const summaryWhen =
    summaryStart && summaryEnd ? `${summaryStart} to ${summaryEnd}` : "Any dates";
  const summaryGuests = `${appliedGuests} ${appliedGuests === "1" ? "guest" : "guests"}`;
  const showsStudentNavigation =
    !accountUser || accountUser.role === "STUDENT";

  return (
    <div className="search-results-page min-h-dvh bg-white text-ink">
      <ScrollAwareSurface
        as="header"
        className="search-results-header sticky top-0 z-30 bg-white [@media(max-width:780px)]:static [@media(max-width:520px)]:[backdrop-filter:none]"
        scrolledClassName="shadow-[0_4px_12px_rgb(0_0_0_/_8%)]"
      >
        <div className="search-results-header-inner mx-auto grid w-[min(1920px,calc(100%-var(--page-gutter-total)))] min-h-[82px] grid-cols-[minmax(0,1fr)_minmax(360px,620px)_minmax(0,1fr)] items-center gap-6 [@media(max-width:1020px)]:grid-cols-[minmax(0,1fr)_minmax(340px,1.5fr)_auto] [@media(max-width:1020px)]:gap-[14px] [@media(max-width:960px)]:w-[min(calc(100%-var(--page-gutter-tablet)),1344px)] [@media(max-width:720px)]:w-[calc(100%-var(--page-gutter-mobile))]! [@media(max-width:780px)]:min-h-[70px] [@media(max-width:780px)]:grid-cols-[minmax(0,1fr)_auto] [@media(max-width:780px)]:[&_.browse-account-actions]:col-start-2 [@media(max-width:780px)]:[&_.browse-account-actions]:row-start-1 [&_.browse-account-actions]:whitespace-nowrap [@media(max-width:1020px)]:[&_.browse-host-link]:hidden">
          <HostelloBrand
            className="inline-flex w-fit items-center text-title font-[750] tracking-[-0.045em] text-brand [font-family:'Arial_Rounded_MT_Bold','Trebuchet_MS',var(--font-inter),sans-serif] [@media(max-width:780px)]:hidden"
          />

          <button
            aria-label="Edit search"
            ref={summaryButtonRef}
            className="col-span-full col-start-1 row-start-2 mb-3 hidden min-h-12 w-full cursor-pointer items-center gap-3 rounded-full border border-line bg-white px-4 text-left shadow-[0_2px_8px_rgb(15_23_42_/_8%)] [@media(max-width:520px)]:flex"
            onClick={() => {
              setFilterError(null);
              setMobileSearchOpen(true);
            }}
            type="button"
          >
            <Search aria-hidden="true" className="shrink-0 text-ink" size={18} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label font-semibold text-ink">
                {summaryWhere}
              </span>
              <span className="block truncate text-label text-muted">
                {summaryWhen}, {summaryGuests}
              </span>
            </span>
          </button>
          <form
            className={`search-compact-form grid min-h-[54px] grid-cols-[minmax(120px,1.35fr)_minmax(96px,0.9fr)_minmax(96px,0.9fr)_minmax(110px,1fr)_40px] items-center rounded-xl border border-line bg-white p-[5px] shadow-[0_2px_8px_rgb(15_23_42_/_8%)] [@media(max-width:780px)]:col-span-full [@media(max-width:780px)]:col-start-1 [@media(max-width:780px)]:row-start-2 [@media(max-width:780px)]:mb-3 ${mobileSearchOpen ? "[@media(max-width:520px)]:fixed [@media(max-width:520px)]:inset-0 [@media(max-width:520px)]:z-50 [@media(max-width:520px)]:h-dvh [@media(max-width:520px)]:grid-cols-1 [@media(max-width:520px)]:content-start [@media(max-width:520px)]:gap-4 [@media(max-width:520px)]:overflow-y-auto [@media(max-width:520px)]:rounded-none [@media(max-width:520px)]:border-0 [@media(max-width:520px)]:bg-white [@media(max-width:520px)]:p-4 [@media(max-width:520px)]:pb-[calc(16px+env(safe-area-inset-bottom))] [@media(max-width:520px)]:shadow-none" : "[@media(max-width:520px)]:hidden"}`}
            onSubmit={submitSearch}
            role="search"
          >
            <div className="hidden items-center justify-between [@media(max-width:520px)]:flex">
              <h2 className="m-0 text-title font-bold">Search hostels</h2>
              <button
                aria-label="Close search"
                className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink"
                onClick={() => setMobileSearchOpen(false)}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            <label className="search-compact-location flex min-h-[36px] min-w-0 flex-col justify-center gap-px border-r border-line px-[14px] focus-within:outline-2 focus-within:outline-brand focus-within:-outline-offset-2 [@media(max-width:520px)]:min-h-14 [@media(max-width:520px)]:rounded-xl [@media(max-width:520px)]:border [@media(max-width:520px)]:px-3">
              <span className="text-label leading-[1.25] font-bold text-ink">
                Where
              </span>
              <input
                aria-label="Search destination"
                autoComplete="off"
                ref={destinationInputRef}
                className="w-full min-w-0 border-0 bg-transparent p-0 text-meta leading-[1.4] text-muted outline-none placeholder:text-muted placeholder:opacity-100"
                onChange={(event) => {
                  setDestination(event.target.value);
                  setIsNearby(false);
                }}
                placeholder="Search any city"
                type="search"
                value={destination}
              />
            </label>
            <label className="search-compact-static flex min-h-[36px] min-w-0 flex-col justify-center gap-px border-r border-line px-[14px] focus-within:outline-2 focus-within:outline-brand focus-within:-outline-offset-2 [@media(max-width:520px)]:min-h-14 [@media(max-width:520px)]:rounded-xl [@media(max-width:520px)]:border [@media(max-width:520px)]:px-3">
              <span className="text-label leading-[1.25] font-bold text-ink">
                Check-in
              </span>
              <input
                aria-label="Check-in date"
                className="w-full min-w-0 border-0 bg-transparent p-0 text-meta text-muted outline-none"
                onChange={(event) => setMoveInDate(event.target.value)}
                type="date"
                value={moveInDate}
              />
            </label>
            <label className="search-compact-static flex min-h-[36px] min-w-0 flex-col justify-center gap-px border-r border-line px-[14px] focus-within:outline-2 focus-within:outline-brand focus-within:-outline-offset-2 [@media(max-width:520px)]:min-h-14 [@media(max-width:520px)]:rounded-xl [@media(max-width:520px)]:border [@media(max-width:520px)]:px-3">
              <span className="text-label leading-[1.25] font-bold text-ink">
                Check-out
              </span>
              <input
                aria-label="Check-out date"
                className="w-full min-w-0 border-0 bg-transparent p-0 text-meta text-muted outline-none"
                onChange={(event) => setCheckOutDate(event.target.value)}
                type="date"
                value={checkOutDate}
              />
            </label>
            <label className="search-compact-static flex min-h-[36px] min-w-0 flex-col justify-center gap-px border-r border-line px-[14px] focus-within:outline-2 focus-within:outline-brand focus-within:-outline-offset-2 [@media(max-width:520px)]:min-h-14 [@media(max-width:520px)]:rounded-xl [@media(max-width:520px)]:border [@media(max-width:520px)]:px-3">
              <span className="text-label leading-[1.25] font-bold text-ink">
                Guests
              </span>
              <select
                aria-label="Guests"
                className="w-full min-w-0 cursor-pointer border-0 bg-transparent p-0 text-meta text-muted outline-none"
                onChange={(event) => setGuests(event.target.value)}
                value={guests}
              >
                {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={String(count)}>
                    {count} {count === 1 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            </label>
            <button
              aria-label="Search hostels"
              className="search-compact-submit grid size-[38px] cursor-pointer place-items-center rounded-full border-0 bg-brand text-white transition-colors duration-[160ms] hover:bg-brand-dark [@media(max-width:520px)]:h-12 [@media(max-width:520px)]:w-full [@media(max-width:520px)]:grid-flow-col [@media(max-width:520px)]:gap-2 [@media(max-width:520px)]:rounded-xl"
              type="submit"
            >
              <Search aria-hidden="true" size={17} />
              <span className="hidden text-body font-semibold [@media(max-width:520px)]:inline">
                Search hostels
              </span>
            </button>
            {filterError ? (
              <p
                className="col-span-full m-0 text-label text-danger"
                role="alert"
              >
                {filterError}
              </p>
            ) : null}
          </form>

          <BrowseAccountActions user={accountUser} />
        </div>
      </ScrollAwareSurface>

      <div className="search-filter-bar sticky top-[82px] z-[15] border-b border-line bg-white/[0.97] [@media(max-width:780px)]:top-0">
        <div className="search-filter-inner mx-auto w-[min(1920px,calc(100%-var(--page-gutter-total)))] [@media(max-width:960px)]:w-[min(calc(100%-var(--page-gutter-tablet)),1344px)] [@media(max-width:720px)]:w-[calc(100%-var(--page-gutter-mobile))]!">
          <details className="search-filter-details py-3">
            <summary className="search-filter-control inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-white px-4 text-label font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
              <SlidersHorizontal aria-hidden="true" size={16} />
              Filters
              {(appliedFilters.gender ||
                appliedFilters.minPrice ||
                appliedFilters.maxPrice ||
                appliedFilters.amenities.length > 0) && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-meta text-brand-dark">
                  Active
                </span>
              )}
            </summary>
            <form
              aria-label="Hostel filters"
              className="search-filter-form mt-3 grid max-h-[calc(100dvh-9rem)] gap-4 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={applyFilters}
            >
              <label className="grid min-w-0 gap-1 text-label font-medium">
                Hostel type
                <select
                  className="min-h-11 rounded-lg border border-line bg-white px-3 text-label"
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      gender: event.target.value as typeof current.gender,
                    }))
                  }
                  value={filters.gender}
                >
                  <option value="">All genders</option>
                  <option value="FEMALE">Women only</option>
                  <option value="MALE">Men only</option>
                  <option value="MIXED">All genders accepted</option>
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-label font-medium">
                Sort by
                <select
                  className="min-h-11 rounded-lg border border-line bg-white px-3 text-label"
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      sort: event.target.value as HostelSearchSort,
                    }))
                  }
                  value={filters.sort}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-label font-medium">
                Minimum monthly price (PKR)
                <input
                  className="min-h-11 rounded-lg border border-line px-3 text-label"
                  inputMode="numeric"
                  min="0"
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      minPrice: event.target.value,
                    }))
                  }
                  type="number"
                  value={filters.minPrice}
                />
              </label>
              <label className="grid min-w-0 gap-1 text-label font-medium">
                Maximum monthly price (PKR)
                <input
                  className="min-h-11 rounded-lg border border-line px-3 text-label"
                  inputMode="numeric"
                  min="0"
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      maxPrice: event.target.value,
                    }))
                  }
                  type="number"
                  value={filters.maxPrice}
                />
              </label>
              <fieldset className="grid gap-2 border-0 p-0 sm:col-span-2 lg:col-span-4">
                <legend className="mb-1 text-label font-semibold">Amenities</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
                  {AMENITIES.map((amenity) => (
                    <label
                      className="inline-flex min-h-11 items-center gap-2 text-label"
                      key={amenity.id}
                    >
                      <input
                        checked={filters.amenities.includes(amenity.id)}
                        onChange={(event) =>
                          setFilters((current) => ({
                            ...current,
                            amenities: event.target.checked
                              ? [...current.amenities, amenity.id]
                              : current.amenities.filter(
                                  (value) => value !== amenity.id,
                                ),
                          }))
                        }
                        type="checkbox"
                        value={amenity.id}
                      />
                      {amenity.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {filterError && (
                <p className="m-0 text-label text-danger" role="alert">
                  {filterError}
                </p>
              )}
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
                <button
                  className="inline-flex min-h-11 items-center justify-center rounded-full border-0 bg-brand px-5 font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                  type="submit"
                >
                  Apply filters
                </button>
                <button
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-white px-5 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                  onClick={clearFilters}
                  type="button"
                >
                  Clear filters
                </button>
              </div>
            </form>
          </details>
        </div>
      </div>

      <main id="main-content" className="search-results-main mx-auto w-[min(1920px,calc(100%-var(--page-gutter-total)))] pt-[30px] pb-16 [@media(max-width:960px)]:w-[min(calc(100%-var(--page-gutter-tablet)),1344px)] [@media(max-width:720px)]:w-[calc(100%-var(--page-gutter-mobile))]! [@media(max-width:780px)]:pt-6">
        <div className="search-results-layout grid grid-cols-[minmax(0,1.3fr)_minmax(340px,0.9fr)] items-start gap-[clamp(24px,3vw,42px)] [@media(max-width:1020px)]:grid-cols-[minmax(0,1.25fr)_minmax(290px,0.85fr)] [@media(max-width:1020px)]:gap-[22px] [@media(max-width:780px)]:grid-cols-[minmax(0,1fr)]">
          <section
            aria-label="Hostel listings"
            className="search-results-content min-w-0"
          >
            <div className="search-results-heading mb-[6px] flex items-baseline justify-between gap-[18px] [@media(max-width:520px)]:items-start [@media(max-width:520px)]:flex-col [@media(max-width:520px)]:gap-1">
              <h1 className="m-0 text-headline leading-[1.3] font-[650] tracking-[-0.035em]">
                {pageTitle}
              </h1>
              {!isLoading && !searchError && totalHostels > 0 && (
                <p aria-live="polite" className="m-0 flex-none text-label text-muted" role="status">
                  {totalHostels} {totalHostels === 1 ? "hostel" : "hostels"}
                  {appliedCity ? ` in ${appliedCity}` : ""}
                </p>
              )}
            </div>

            <p className="search-price-note mt-0 mb-[18px] text-meta text-muted">
              Prices include monthly rent
            </p>
            {activeFilterTags.length > 0 && (
              <div
                aria-label="Active filters"
                className="mb-4 flex flex-wrap gap-2"
              >
                {activeFilterTags.map((filter) => (
                  <button
                    aria-label={`Remove ${filter.label} filter`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface-muted px-3 text-label text-ink"
                    key={filter.id}
                    onClick={() => removeAppliedFilter(filter.id)}
                    type="button"
                  >
                    {filter.label}
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
                {activeFilterTags.length > 1 && (
                  <button
                    className="inline-flex min-h-11 items-center border-0 bg-transparent px-2 text-label font-semibold text-brand-dark underline underline-offset-2 hover:text-brand"
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear all
                  </button>
                )}
              </div>
            )}

            {accountUser?.role !== "OWNER" &&
              accountUser?.role !== "ADMIN" && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted px-4 py-3">
                  <p className="m-0 text-label text-muted">
                    Want to know when a matching hostel has space for your stay?
                  </p>
                  {appliedNearby && !alertNearbyCoordinatesLoaded ? (
                    <p className="m-0 text-label text-muted" role="status">
                      Loading nearby location…
                    </p>
                  ) : appliedNearby && !alertNearbyCoordinates ? (
                    <p className="m-0 text-label text-muted" role="status">
                      Nearby location is unavailable. Start a new Nearby search to save this location.
                    </p>
                  ) : (
                    <Link
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand bg-white px-4 text-label font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                      href={availabilityAlertHref}
                    >
                      Create availability alert
                    </Link>
                  )}
                </div>
              )}

            {isLoading && (
              <>
                <p className="sr-only" role="status">
                  Finding hostels…
                </p>
                <ResultsSkeleton />
              </>
            )}
            {searchError && (
              <div
                className="search-results-message m-0 py-[30px] text-label text-muted"
                role="alert"
              >
                <p className="m-0">{searchError}</p>
                <button
                  className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-control-border bg-white px-4 font-semibold text-ink btn-secondary"
                  onClick={retry}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}
            {!isLoading && !searchError && hostels.length === 0 && (
              <div className="search-results-message py-[30px]">
                <p className="m-0 text-body font-semibold text-ink" role="status">
                  {appliedMoveInDate
                    ? `No hostels have space for ${appliedGuests} ${
                        appliedGuests === "1" ? "guest" : "guests"
                      } on ${appliedMoveInDate}.`
                    : appliedCity
                      ? `No hostels found in ${appliedCity} yet.`
                      : "No active hostel listings yet."}
                </p>
                {activeFilterTags.length > 0 ? (
                  <>
                    <p className="mt-2 mb-0 max-w-prose text-label text-muted">
                      Your filters may be hiding matches. Remove them to see every hostel
                      {appliedCity ? ` in ${appliedCity}` : ""}.
                    </p>
                    <button
                      className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-control-border bg-white px-4 font-semibold text-ink btn-secondary"
                      onClick={clearFilters}
                      type="button"
                    >
                      Clear filters
                    </button>
                  </>
                ) : null}
              </div>
            )}
            {!isLoading && !searchError && hostels.length > 0 && (
              <>
                {saved.favoriteError && accountUser?.role === "STUDENT" ? (
                  <p className="mt-0 mb-3 text-label leading-[1.4] text-danger" role="alert">
                    {saved.favoriteError}{" "}
                    <button
                      className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-bold underline underline-offset-[2px]"
                      onClick={saved.reloadFavorites}
                      type="button"
                    >
                      Try again
                    </button>
                  </p>
                ) : null}
                <div className="search-result-grid grid grid-cols-2 gap-x-[18px] gap-y-6 [@media(max-width:520px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:520px)]:gap-y-[22px]">
                  {hostels.map((hostel, index) => (
                    <HostelCard
                      accountRole={accountUser?.role ?? null}
                      favoriteError={saved.favoriteError}
                      favoriteStateReady={saved.favoriteStateReady}
                      hostel={hostel}
                      isFirst={index === 0}
                      isSaved={hostel.slug ? saved.savedSlugs.has(hostel.slug) : false}
                      key={hostel.id}
                      onFavoriteChange={saved.updateFavorite}
                      priority={index < 4}
                    />
                  ))}
                </div>
                <nav
                  aria-label="Listing pages"
                  className="search-pagination mt-[42px] flex flex-wrap items-center justify-center gap-2"
                >
                  <button
                    aria-label="Previous page"
                    className="relative grid size-9 min-w-9 cursor-pointer place-items-center before:absolute before:-inset-1 before:content-[''] rounded-full border-0 bg-transparent px-[9px] text-label text-ink hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-muted disabled:opacity-50 motion-reduce:scroll-auto motion-reduce:transition-none"
                    disabled={page === 1}
                    onClick={() => selectPage(page - 1)}
                    type="button"
                  >
                    <ChevronLeft aria-hidden="true" size={17} />
                  </button>
                  {pageCount > 5 && getPaginationPages(page, pageCount)[0] > 1 ? (
                    <>
                      <button
                        aria-current={page === 1 ? "page" : undefined}
                        aria-label="Page 1"
                        className={`relative grid size-9 min-w-9 cursor-pointer place-items-center before:absolute before:-inset-1 before:content-[''] rounded-full border-0 px-[9px] text-label ${
                          page === 1 ? "bg-ink text-white" : "bg-transparent text-ink hover:bg-surface-muted"
                        }`}
                        onClick={() => selectPage(1)}
                        type="button"
                      >
                        1
                      </button>
                      <span aria-hidden="true">…</span>
                    </>
                  ) : null}
                  {getPaginationPages(page, pageCount).map((pageNumber) => (
                    <button
                      aria-current={pageNumber === page ? "page" : undefined}
                      aria-label={`Page ${pageNumber}`}
                      className={`relative grid size-9 min-w-9 cursor-pointer place-items-center before:absolute before:-inset-1 before:content-[''] rounded-full border-0 px-[9px] text-label motion-reduce:scroll-auto motion-reduce:transition-none ${
                        pageNumber === page
                          ? "bg-ink text-white"
                          : "bg-transparent text-ink hover:bg-surface-muted"
                      }`}
                      key={pageNumber}
                      onClick={() => selectPage(pageNumber)}
                      type="button"
                    >
                      {pageNumber}
                    </button>
                  ))}
                  {pageCount > 5 &&
                    getPaginationPages(page, pageCount)[4] < pageCount ? (
                    <>
                      <span aria-hidden="true">…</span>
                      <button
                        aria-current={page === pageCount ? "page" : undefined}
                        aria-label={`Page ${pageCount}`}
                        className={`relative grid size-9 min-w-9 cursor-pointer place-items-center before:absolute before:-inset-1 before:content-[''] rounded-full border-0 px-[9px] text-label motion-reduce:scroll-auto motion-reduce:transition-none ${
                          page === pageCount
                            ? "bg-ink text-white"
                            : "bg-transparent text-ink hover:bg-surface-muted"
                        }`}
                        onClick={() => selectPage(pageCount)}
                        type="button"
                      >
                        {pageCount}
                      </button>
                    </>
                  ) : null}
                  <button
                    aria-label="Next page"
                    className="relative grid size-9 min-w-9 cursor-pointer place-items-center before:absolute before:-inset-1 before:content-[''] rounded-full border-0 bg-transparent px-[9px] text-label text-ink hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-muted disabled:opacity-50 motion-reduce:scroll-auto motion-reduce:transition-none"
                    disabled={page === pageCount}
                    onClick={() => selectPage(page + 1)}
                    type="button"
                  >
                    <ChevronRight aria-hidden="true" size={17} />
                  </button>
                </nav>
              </>
            )}
          </section>

          <MapPreview city={appliedCity} />
        </div>
      </main>

      <div
        className={`search-results-footer border-t border-line bg-canvas pt-[34px] pr-[max(32px,calc((100%-1440px)/2))] pb-[18px] pl-[max(32px,calc((100%-1440px)/2))] [@media(max-width:780px)]:px-5 [@media(max-width:520px)]:px-4 ${
          showsStudentNavigation
            ? "[@media(max-width:720px)]:pb-[calc(5rem+env(safe-area-inset-bottom))]"
            : ""
        }`}
      >
        <div className="search-footer-columns grid grid-cols-3 gap-[30px] pb-[30px] [@media(max-width:520px)]:grid-cols-2 [@media(max-width:520px)]:gap-x-4 [@media(max-width:520px)]:gap-y-6">
          <div className="flex flex-col items-start gap-[10px]">
            <h2 className="m-0 mb-[2px] text-label font-bold">Support</h2>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/contact">Contact HostelLo</Link>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/search">Browse hostels</Link>
          </div>
          <div className="flex flex-col items-start gap-[10px]">
            <h2 className="m-0 mb-[2px] text-label font-bold">For students</h2>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/search">Find a hostel</Link>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/">Explore HostelLo</Link>
          </div>
          <div className="flex flex-col items-start gap-[10px]">
            <h2 className="m-0 mb-[2px] text-label font-bold">For hostel owners</h2>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/signup?role=OWNER">List your hostel</Link>
            <Link className="text-meta text-muted hover:text-ink hover:underline hover:underline-offset-[3px]" href="/login">Sign in</Link>
          </div>
        </div>
        <div className="search-footer-bottom flex justify-between gap-[18px] border-t border-line pt-[17px] text-meta text-muted [@media(max-width:520px)]:flex-col [@media(max-width:520px)]:gap-[6px]">
          <span>Made for student stays in Pakistan</span>
        </div>
      </div>
      {showsStudentNavigation && (
        <MobileTabNavigation
          activeTab="explore"
          role={accountUser?.role ?? null}
        />
      )}
    </div>
  );
}

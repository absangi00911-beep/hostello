"use client";

import { FallbackImage } from "@/components/FallbackImage";
import { Plus } from "@/components/icons/HostelloIcons";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { loadAnalytics, type AnalyticsData } from "./AnalyticsPage";
import { PendingRequestsCallout } from "./PendingRequestsCallout";
import {
  STATUS_FILTERS,
  getListingStatusLabel,
  parseListingsPage,
  readListingsError,
  type ListingStatus,
  type ListingStatusFilter,
  type OwnerListing,
} from "./ownerListings";
import {
  EmptyState,
  FilterTabs,
  PageHeader,
  SkeletonBlock,
  Stat,
  StatStrip,
  focusRing,
  ownerCurrency,
  ownerNumber,
} from "./ownerUi";

const PAGE_SIZE = 20;

const listingStatusTone: Record<ListingStatus, StatusTone> = {
  ACTIVE: "info",
  PENDING_REVIEW: "warning",
  DRAFT: "neutral",
  SUSPENDED: "danger",
};

function StatusNote({ status }: { status: ListingStatus }) {
  const note =
    status === "PENDING_REVIEW"
      ? "Under review. It isn't visible to students until it is approved."
      : status === "DRAFT"
        ? "Draft. It isn't visible to students yet."
        : status === "SUSPENDED"
          ? "Suspended and hidden from students."
          : null;
  if (!note) return null;
  return (
    <p className="m-0 text-label leading-snug text-muted">
      {note}
      {status === "SUSPENDED" ? (
        <>
          {" "}
          <Link
            className="font-semibold text-brand-dark hover:underline"
            href="/contact"
          >
            Contact support
          </Link>
        </>
      ) : null}
    </p>
  );
}

function ListingCard({ listing }: { listing: OwnerListing }) {
  const location = [listing.area, listing.city].filter(Boolean).join(", ");
  const editHref = `/owner/listings/${encodeURIComponent(listing.id)}/edit`;
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] sm:block">
        <div className="relative aspect-square bg-surface-muted sm:aspect-[16/10]">
          <FallbackImage
            alt=""
            className="object-cover"
            fallback={null}
            fill
            sizes="(max-width: 639px) 96px, (max-width: 1279px) 50vw, 33vw"
            src={listing.coverImage}
          />
          <span className="absolute left-2 top-2 hidden sm:inline-flex">
            <StatusBadge tone={listingStatusTone[listing.status]}>
              {getListingStatusLabel(listing.status)}
            </StatusBadge>
          </span>
        </div>
        <div className="grid min-w-0 content-start gap-1 p-3 sm:p-4">
          <h3 className="m-0 min-w-0 truncate text-body font-semibold text-ink">
            {listing.name}
          </h3>
          <p className="m-0 truncate text-label text-muted">{location}</p>
          <div className="mt-1 sm:hidden">
            <StatusBadge tone={listingStatusTone[listing.status]}>
              {getListingStatusLabel(listing.status)}
            </StatusBadge>
          </div>
        </div>
      </div>

      <div className="grid flex-1 content-start gap-3 border-t border-line p-3 sm:p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-label text-muted">
          <strong className="whitespace-nowrap text-body font-bold tabular-nums text-ink">
            {ownerCurrency.format(listing.pricePerMonth)}
            <span className="font-normal text-muted"> / month</span>
          </strong>
          <span className="whitespace-nowrap">
            {listing.rooms} {listing.rooms === 1 ? "room" : "rooms"}
          </span>
          <span className="whitespace-nowrap">
            {listing.capacity} {listing.capacity === 1 ? "bed" : "beds"}
          </span>
          {listing.reviewCount > 0 ? (
            <span className="whitespace-nowrap">
              {`★ ${listing.rating.toFixed(1)} (${listing.reviewCount})`}
            </span>
          ) : null}
        </div>
        <StatusNote status={listing.status} />
      </div>

      {listing.status !== "SUSPENDED" ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line px-3 py-2 sm:px-4">
          <Link className={buttonClassName("secondary")} href={editHref}>
            Edit
          </Link>
          <Link
            className={buttonClassName("link")}
            href={`/owner/listings/${encodeURIComponent(listing.id)}/blocked-dates`}
          >
            Blocked dates
          </Link>
          {listing.status === "ACTIVE" ? (
            <Link
              className={`${buttonClassName("link")} xl:ml-auto`}
              href={`/hostels/${encodeURIComponent(listing.slug)}`}
            >
              View public listing
            </Link>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function ListingSkeletons() {
  return (
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div className="overflow-hidden rounded-xl border border-line bg-surface" key={key}>
          <SkeletonBlock className="aspect-[16/10] rounded-none" />
          <div className="grid gap-2 p-4">
            <SkeletonBlock className="h-5 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
            <SkeletonBlock className="mt-2 h-9 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export type OverviewState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; data: AnalyticsData };

export function OverviewStatsView({ state }: { state: OverviewState }) {
  if (state.kind === "error") return null;

  if (state.kind === "loading") {
    return (
      <div
        aria-hidden="true"
        className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4"
      >
        {[0, 1, 2, 3].map((key) => (
          <div className="bg-surface px-4 py-4 sm:px-5" key={key}>
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="mt-3 h-7 w-24" />
          </div>
        ))}
      </div>
    );
  }

  const { data } = state;
  return (
    <div className="mb-8">
      <StatStrip columns="hero" label="Performance summary">
        <Stat emphasis label="Revenue" value={ownerCurrency.format(data.totalRevenue)} />
        <Stat label="Listing views" value={ownerNumber.format(data.totalViews)} />
        <Stat label="Booking requests" value={ownerNumber.format(data.totalRequests)} />
        <Stat
          hint={`${data.conversionRate.toFixed(1)}% of requests`}
          label="Confirmed"
          value={ownerNumber.format(data.confirmedBookings)}
        />
      </StatStrip>
    </div>
  );
}

/** Headline numbers. Fails soft: if analytics is unavailable the listings below still work. */
function OverviewStats() {
  const [state, setState] = useState<OverviewState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    loadAnalytics(controller.signal)
      .then((data) => setState({ kind: "ready", data }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: "error" });
      });
    return () => controller.abort();
  }, []);

  return <OverviewStatsView state={state} />;
}

export interface OwnerDashboardContentProps {
  ownerName: string;
  filter: ListingStatusFilter;
  items: OwnerListing[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  onFilterChange: (filter: ListingStatusFilter) => void;
  onLoadMore: () => void;
  onRetry: () => void;
}

export function OwnerDashboardContent({
  ownerName,
  filter,
  items,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  onFilterChange,
  onLoadMore,
  onRetry,
}: OwnerDashboardContentProps) {
  return (
    <main id="main-content" className="w-full">
      <PageHeader
        actions={
          <Link className={buttonClassName("primary")} href="/owner/listings/new">
            <Plus aria-hidden="true" size={18} />
            Add listing
          </Link>
        }
        actionsClassName="hidden md:flex"
        description={`Welcome back, ${ownerName}. Manage your listings here.`}
        title="Host dashboard"
      />

      <PendingRequestsCallout />

      <OverviewStats />

      <section aria-labelledby="owner-listings-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div>
            <h2
              className="m-0 text-title font-semibold text-ink"
              id="owner-listings-heading"
            >
              Your listings
            </h2>
            <p aria-live="polite" className="mb-0 mt-0.5 text-label text-muted">
              {isLoading
                ? "Loading…"
                : loadError
                  ? ""
                  : `${total} ${total === 1 ? "listing" : "listings"}`}
            </p>
          </div>
          <FilterTabs
            label="Filter listings by status"
            onChange={onFilterChange}
            options={STATUS_FILTERS}
            value={filter}
          />
        </div>

        {isLoading ? (
          <>
            <LoadingState className="sr-only" message="Loading listings..." />
            <ListingSkeletons />
          </>
        ) : loadError ? (
          <div className="rounded-xl border border-danger bg-surface p-5" role="alert">
            <p className="m-0 text-danger">{loadError}</p>
            <button
              className={`${buttonClassName("secondary")} mt-3`}
              onClick={onRetry}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            action={
              filter === "ALL" ? (
                <Link className={buttonClassName("primary")} href="/owner/listings/new">
                  Add listing
                </Link>
              ) : null
            }
            title={filter === "ALL" ? "No listings yet" : undefined}
          >
            {filter === "ALL"
              ? "You don't have any listings yet. Use “Add listing” to create your first one."
              : `No ${getFilterNoun(filter)} listings.`}
          </EmptyState>
        ) : (
          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </ul>
        )}

        {moreError ? (
          <p
            className="mt-4 rounded-xl border border-danger bg-surface px-4 py-3 text-label text-danger"
            role="alert"
          >
            {moreError}
          </p>
        ) : null}

        {hasMore && !isLoading && !loadError ? (
          <div className="mt-6 flex justify-center">
            <button
              className={buttonClassName("secondary")}
              disabled={isLoadingMore}
              onClick={onLoadMore}
              type="button"
            >
              <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more</LoadingLabel>
            </button>
          </div>
        ) : null}
      </section>

      <Link
        aria-label="Add listing"
        className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-40 grid size-14 place-items-center rounded-full bg-brand text-white no-underline shadow-[0_6px_16px_rgb(37_99_235/0.4)] md:hidden ${focusRing}`}
        href="/owner/listings/new"
      >
        <Plus aria-hidden="true" size={24} />
      </Link>
    </main>
  );
}

function getFilterNoun(filter: ListingStatusFilter): string {
  if (filter === "DRAFT") return "draft";
  return STATUS_FILTERS.find((entry) => entry.value === filter)?.label.toLowerCase() ?? "";
}

async function fetchListings(
  filter: ListingStatusFilter,
  page: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  if (filter !== "ALL") params.set("status", filter);
  const response = await fetch(`/api/hostels/mine?${params.toString()}`, {
    signal,
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readListingsError(payload, "Could not load your listings."));
  }
  const parsed = parseListingsPage(payload);
  if (!parsed) throw new Error("Could not load your listings.");
  return parsed;
}

export function OwnerDashboard({ ownerName }: { ownerName: string }) {
  const [filter, setFilter] = useState<ListingStatusFilter>("ALL");
  const [items, setItems] = useState<OwnerListing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setMoreError(null);
    setItems([]);
    fetchListings(filter, 1, controller.signal)
      .then((result) => {
        setItems(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load your listings."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [filter, retryCount]);

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchListings(filter, page + 1);
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.data.filter((item) => !seen.has(item.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      setMoreError(
        describeRequestError(error, "Could not load more listings."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [filter, page]);

  return (
    <OwnerDashboardContent
      filter={filter}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      items={items}
      loadError={loadError}
      moreError={moreError}
      onFilterChange={setFilter}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      ownerName={ownerName}
      total={total}
    />
  );
}

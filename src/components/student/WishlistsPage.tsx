"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Heart } from "@/components/icons/HostelloIcons";
import type { HostelListing } from "@/components/home/HostelRow";
import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { Skeleton } from "@/components/ui/Skeleton";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { requestFavoriteChange } from "@/lib/hostel-favorite";
import { describeRequestError } from "@/lib/request-errors";
import { SavedHostelCard } from "./SavedHostelCard";
import { EmptyPanel, FilterChips, Notice, focusRing, type ChipOption } from "./kit";
import { parseFavoritesPage, readApiError, type FavoritesPage } from "./student-data";

type SortKey = "saved" | "price-asc" | "price-desc" | "rating";

const sortLabels: Record<SortKey, string> = {
  saved: "Recently saved",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
};

async function loadFavorites(page: number, signal?: AbortSignal): Promise<FavoritesPage> {
  const response = await fetch(`/api/favorites?page=${page}&limit=20`, { signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new Error(readApiError(payload) ?? "Could not load your saved hostels.");
  }

  const result = parseFavoritesPage(payload);
  if (!result || result.page !== page) {
    throw new Error("The saved-hostel response was invalid. Please try again.");
  }
  return result;
}

const gridClassName = "m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:grid-cols-3 min-[1280px]:grid-cols-4";

function LoadingCards() {
  return (
    <div aria-busy="true" role="status">
      <p className="sr-only">Loading saved hostels...</p>
      <div aria-hidden="true" className={gridClassName}>
        {Array.from({ length: 6 }, (_, index) => (
          <div className="overflow-hidden rounded-xl border border-line bg-surface" key={index}>
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="grid gap-2 p-3">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WishlistsPageContent({
  error,
  hasMore,
  hostels,
  isLoading,
  isLoadingMore,
  onLoadMore,
  onRetry,
  onToggleSaved = () => {},
  pendingSlug = null,
  removedSlugs = new Set<string>(),
  saveError = null,
  statusMessage = "",
}: {
  error: string | null;
  hasMore: boolean;
  hostels: HostelListing[];
  isLoading: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** Removes a saved hostel, or saves it again after removal. */
  onToggleSaved?: (hostel: HostelListing, currentlySaved: boolean) => void;
  pendingSlug?: string | null;
  removedSlugs?: ReadonlySet<string>;
  saveError?: string | null;
  statusMessage?: string;
}) {
  const [city, setCity] = useState("all");
  const [sort, setSort] = useState<SortKey>("saved");

  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const hostel of hostels) counts.set(hostel.city, (counts.get(hostel.city) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [hostels]);

  // A city that no longer has any loaded hostel (all removed and reloaded) falls back to "all".
  const activeCity = cities.some(([name]) => name === city) ? city : "all";

  const visible = useMemo(() => {
    const filtered = activeCity === "all" ? hostels : hostels.filter((hostel) => hostel.city === activeCity);
    if (sort === "saved") return filtered;
    return [...filtered].sort((a, b) =>
      sort === "price-asc"
        ? a.pricePerMonth - b.pricePerMonth
        : sort === "price-desc"
          ? b.pricePerMonth - a.pricePerMonth
          : b.rating - a.rating || b.reviewCount - a.reviewCount,
    );
  }, [hostels, activeCity, sort]);

  if (isLoading) return <LoadingCards />;
  if (error && hostels.length === 0) return <LoadErrorPanel message={error} onRetry={onRetry} />;

  if (hostels.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <EmptyPanel
          actions={
            <Link className={buttonClassName("primary")} href="/">
              Explore hostels
            </Link>
          }
          body="Save a hostel while exploring and it will appear here."
          icon={Heart}
          title="No saved hostels yet"
        />
      </div>
    );
  }

  const cityOptions: ChipOption<string>[] = [
    { value: "all", label: "All cities", count: hostels.length },
    ...cities.map(([name, count]) => ({ value: name, label: name, count })),
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {error ? (
        <div className="flex flex-wrap items-center gap-3">
          <Notice tone="danger">{error}</Notice>
          <button
            className="btn-secondary inline-flex min-h-11 items-center rounded-lg border border-control-border bg-surface px-4 text-label font-semibold text-ink disabled:opacity-60"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : null}
      <p className="sr-only" role="status">
        {statusMessage}
      </p>
      {saveError ? <AuthNotice tone="error">{saveError}</AuthNotice> : null}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {cities.length > 1 ? (
          <FilterChips label="Filter by city" onChange={setCity} options={cityOptions} value={activeCity} />
        ) : (
          <p className="m-0 text-label text-muted">
            {hostels.length} saved {hostels.length === 1 ? "hostel" : "hostels"}
          </p>
        )}
        <div className="flex items-center gap-2 md:flex-none">
          <label className="text-label font-semibold text-muted" htmlFor="wishlist-sort">
            Sort
          </label>
          <select
            className={`min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-label font-semibold text-ink md:flex-none ${focusRing}`}
            id="wishlist-sort"
            onChange={(event) => setSort(event.currentTarget.value as SortKey)}
            value={sort}
          >
            {(Object.keys(sortLabels) as SortKey[]).map((key) => (
              <option key={key} value={key}>
                {sortLabels[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul className={gridClassName}>
        {visible.map((hostel) => {
          const removed = removedSlugs.has(hostel.slug);
          const pending = pendingSlug === hostel.slug;
          return (
            <li className="min-w-0" key={hostel.id}>
              <SavedHostelCard
                dimmed={removed}
                footer={
                  <div className="flex items-center justify-between gap-2 pl-3">
                    <span className="text-meta text-muted">
                      {removed ? "Removed from Wishlists" : "Saved"}
                    </span>
                    <button
                      aria-label={
                        removed
                          ? `Save ${hostel.name} to Wishlists again`
                          : `Remove ${hostel.name} from Wishlists`
                      }
                      className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border-0 bg-transparent px-3 text-label font-semibold text-brand-dark underline-offset-2 hover:underline disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
                      disabled={pending}
                      onClick={() => onToggleSaved(hostel, !removed)}
                      type="button"
                    >
                      <LoadingLabel loading={pending} loadingText="Updating…">
                        {removed ? "Save again" : "Remove"}
                      </LoadingLabel>
                    </button>
                  </div>
                }
                hostel={hostel}
                sizes="(max-width: 720px) 48vw, (max-width: 1100px) 30vw, 22vw"
              />
            </li>
          );
        })}
      </ul>

      {hasMore ? (
        <button
          className="btn-secondary mx-auto inline-flex min-h-11 min-w-[9rem] items-center justify-center rounded-lg border border-control-border bg-surface px-4 font-semibold text-ink hover:bg-surface-muted disabled:cursor-wait disabled:opacity-60"
          disabled={isLoadingMore}
          onClick={onLoadMore}
          type="button"
        >
          <LoadingLabel loading={isLoadingMore} loadingText="Loading...">
            Show more
          </LoadingLabel>
        </button>
      ) : null}
    </div>
  );
}

export function WishlistsPage() {
  const [hostels, setHostels] = useState<HostelListing[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [removedSlugs, setRemovedSlugs] = useState<ReadonlySet<string>>(new Set());
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void loadFavorites(1, controller.signal)
      .then((result) => {
        setHostels(result.data);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeRequestError(cause, "Could not load your saved hostels. Please try again."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  async function loadMore() {
    setIsLoadingMore(true);
    setError(null);
    try {
      const result = await loadFavorites(page + 1);
      setHostels((current) => [...current, ...result.data]);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (cause) {
      setError(describeRequestError(cause, "Could not load more saved hostels. Please try again."));
    } finally {
      setIsLoadingMore(false);
    }
  }

  // Cards stay in place after removal (shown as "Removed", with Save again) so that paging
  // does not shift, and the server's answer decides what the card shows.
  async function toggleSaved(hostel: HostelListing, currentlySaved: boolean) {
    setPendingSlug(hostel.slug);
    setSaveError(null);
    const outcome = await requestFavoriteChange(hostel.slug, currentlySaved);
    if (outcome.ok) {
      setRemovedSlugs((current) => {
        const next = new Set(current);
        if (outcome.saved) next.delete(hostel.slug);
        else next.add(hostel.slug);
        return next;
      });
      setStatusMessage(
        outcome.saved
          ? `${hostel.name} saved to Wishlists again.`
          : `${hostel.name} removed from Wishlists.`,
      );
    } else {
      setSaveError(outcome.message);
    }
    setPendingSlug(null);
  }

  return (
    <WishlistsPageContent
      error={error}
      hasMore={hasMore}
      hostels={hostels}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      onToggleSaved={(hostel, currentlySaved) => void toggleSaved(hostel, currentlySaved)}
      pendingSlug={pendingSlug}
      removedSlugs={removedSlugs}
      saveError={saveError}
      statusMessage={statusMessage}
    />
  );
}

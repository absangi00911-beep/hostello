"use client";

import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { requestFavoriteChange } from "@/lib/hostel-favorite";
import Link from "next/link";
import { Star } from "@/components/icons/HostelloIcons";
import { useEffect, useState } from "react";
import type { HostelListing } from "@/components/home/HostelRow";
import { hostelCardImageClassName } from "@/components/hostel-card-styles";
import { HostelCardImage } from "@/components/HostelCardImage";
import { AccountPageHeader } from "@/components/layout/AccountPageHeader";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

interface FavoritesPage {
  data: HostelListing[];
  page: number;
  hasMore: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHostelListing(value: unknown): value is HostelListing {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.slug === "string" &&
    typeof value.name === "string" &&
    typeof value.city === "string" &&
    (typeof value.area === "string" || value.area === null) &&
    typeof value.pricePerMonth === "number" &&
    Number.isFinite(value.pricePerMonth) &&
    (typeof value.coverImage === "string" || value.coverImage === null) &&
    Array.isArray(value.images) &&
    value.images.every((image) => typeof image === "string") &&
    typeof value.rating === "number" &&
    Number.isFinite(value.rating) &&
    typeof value.reviewCount === "number" &&
    Number.isFinite(value.reviewCount)
  );
}

function readApiError(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : null;
}

function parseFavoritesPage(value: unknown): FavoritesPage | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.data) ||
    !value.data.every(isHostelListing) ||
    typeof value.page !== "number" ||
    !Number.isInteger(value.page) ||
    value.page < 1 ||
    typeof value.hasMore !== "boolean" ||
    (value.hasMore && value.data.length === 0)
  ) {
    return null;
  }

  return {
    data: value.data,
    page: value.page,
    hasMore: value.hasMore,
  };
}

async function loadFavorites(
  page: number,
  signal?: AbortSignal,
): Promise<FavoritesPage> {
  const response = await fetch(`/api/favorites?page=${page}&limit=20`, {
    signal,
  });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      readApiError(payload) ?? "Could not load your saved hostels.",
    );
  }

  const result = parseFavoritesPage(payload);
  if (!result || result.page !== page) {
    throw new Error("The saved-hostel response was invalid. Please try again.");
  }

  return result;
}

function LoadingCards() {
  return (
    <div
      aria-hidden="true"
      className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-x-4 gap-y-6 [@media(max-width:720px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:720px)]:gap-5"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div className="min-w-0 motion-safe:animate-pulse" key={index}>
          <div className="mb-3 aspect-[1.18] rounded-xl bg-surface-muted" />
          <div className="mb-2 h-[14px] w-[76%] rounded-lg bg-surface-muted" />
          <div className="h-[11px] w-[48%] rounded-lg bg-surface-muted" />
        </div>
      ))}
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
  return (
    <main id="main-content" className="flex-1 bg-canvas pt-8 pb-8 md:py-14">
      <div className="mx-auto w-[min(calc(100%-var(--page-gutter-mobile)),640px)] md:w-[min(1040px,calc(100%-var(--page-gutter-total)))]">
        <AccountPageHeader
          title="Wishlists"
          description="Hostels you have saved for later."
        />

        {isLoading ? (
          <section
            aria-busy="true"
            className="py-8 text-label text-muted"
            role="status"
          >
            <p className="m-0">Loading saved hostels...</p>
            <LoadingCards />
          </section>
        ) : error && hostels.length === 0 ? (
          <LoadErrorPanel message={error} onRetry={onRetry} />
        ) : hostels.length === 0 ? (
          <section
            className="rounded-xl border border-line bg-surface p-7"
            role="status"
          >
            <h2 className="m-0 text-title font-semibold text-ink">
              No saved hostels yet
            </h2>
            <p className="mt-2 mb-4 text-body text-muted">
              Save a hostel while exploring and it will appear here.
            </p>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2.5 font-semibold text-white"
              href="/"
            >
              Explore hostels
            </Link>
          </section>
        ) : (
          <>
            {error && (
              <p
                className="mb-5 rounded-xl border border-danger bg-surface p-3 text-label text-danger"
                role="alert"
              >
                {error}{" "}
                <button
                  className="ml-1 border-0 bg-transparent p-0 font-semibold text-current underline underline-offset-2 disabled:opacity-60"
                  disabled={isLoadingMore}
                  onClick={onLoadMore}
                  type="button"
                >
                  Try again
                </button>
              </p>
            )}
            <p className="sr-only" role="status">
              {statusMessage}
            </p>
            {saveError ? <AuthNotice tone="error">{saveError}</AuthNotice> : null}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-x-4 gap-y-6 [@media(max-width:720px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:720px)]:gap-5">
              {hostels.map((hostel) => {
                const image = hostel.coverImage || hostel.images[0];
                const removed = removedSlugs.has(hostel.slug);
                return (
                  <article
                    className={`hostel-card min-w-0 snap-start overflow-hidden rounded-xl border border-line bg-surface ${
                      removed ? "opacity-70" : ""
                    }`}
                    key={hostel.id}
                  >
                    <Link
                      className="hostel-card-link group block min-w-0 text-inherit"
                      href={`/hostels/${hostel.slug}`}
                    >
                      <div className="hostel-card-image relative aspect-[1.18] overflow-hidden bg-brand-soft">
                        <HostelCardImage
                          alt=""
                          className={hostelCardImageClassName}
                          sizes="(max-width: 720px) 90vw, (max-width: 1100px) 45vw, 25vw"
                          src={image}
                        />
                      </div>
                      <div className="hostel-card-details px-[10px] pt-[11px] pb-3 [@media(max-width:720px)]:px-[9px] [@media(max-width:720px)]:pt-[10px] [@media(max-width:720px)]:pb-[11px]">
                        <h2
                          className="m-0 mb-[6px] overflow-hidden text-body font-semibold leading-[1.25] tracking-normal line-clamp-2 [@media(min-width:721px)]:min-h-[2.5em]"
                          id={`wishlist-hostel-title-${hostel.id}`}
                          title={hostel.name}
                        >
                          {hostel.name}
                        </h2>
                        <p className="hostel-card-price m-0 mb-[9px] overflow-hidden text-label leading-[1.43] font-semibold text-ellipsis whitespace-nowrap [@media(max-width:720px)]:text-label [font-family:var(--font-inter),_sans-serif]">
                          PKR {hostel.pricePerMonth.toLocaleString("en-PK")}
                          <span className="text-meta font-[450] text-muted [@media(max-width:720px)]:text-meta">
                            {" / month"}
                          </span>
                        </p>
                        <div className="hostel-card-meta flex items-start justify-between gap-[7px] text-meta text-muted [@media(max-width:720px)]:text-meta">
                          <span className="hostel-card-area min-w-0 flex-1 overflow-hidden line-clamp-2">
                            {hostel.area || hostel.city}
                          </span>
                          <span
                            aria-label={
                              hostel.reviewCount > 0
                                ? `Rated ${hostel.rating.toFixed(1)} out of 5`
                                : "No ratings yet"
                            }
                            className="hostel-card-rating inline-flex min-w-0 flex-[0_0_auto] items-center gap-1 font-semibold text-ink"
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
                      </div>
                    </Link>
                    <div className="flex items-center justify-between gap-2 border-t border-line px-[10px]">
                      <span className="text-meta text-muted">
                        {removed ? "Removed from Wishlists" : "Saved"}
                      </span>
                      <button
                        aria-label={
                          removed
                            ? `Save ${hostel.name} to Wishlists again`
                            : `Remove ${hostel.name} from Wishlists`
                        }
                        className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent px-2 text-label font-semibold text-brand-dark underline-offset-2 hover:underline disabled:cursor-wait disabled:opacity-60"
                        disabled={pendingSlug === hostel.slug}
                        onClick={() => onToggleSaved(hostel, !removed)}
                        type="button"
                      >
                        <LoadingLabel loading={pendingSlug === hostel.slug} loadingText="Updating…">{removed ? "Save again" : "Remove"}</LoadingLabel>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {hasMore && (
              <button
                className="mt-7 mx-auto flex min-h-11 min-w-[140px] items-center justify-center rounded-lg border border-line bg-white px-4 py-2.5 font-semibold text-ink btn-secondary disabled:cursor-wait disabled:opacity-60"
                disabled={isLoadingMore}
                onClick={onLoadMore}
                type="button"
              >
                <LoadingLabel loading={isLoadingMore} loadingText="Loading...">Show more</LoadingLabel>
              </button>
            )}
          </>
        )}
      </div>
    </main>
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
          setError(
            describeRequestError(cause, "Could not load your saved hostels. Please try again."),
          );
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
      setError(
        describeRequestError(cause, "Could not load more saved hostels. Please try again."),
      );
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

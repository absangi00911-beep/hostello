"use client";

import { Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  fieldClassName,
  secondaryButtonClassName,
} from "@/components/owner/ListingFormFields";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { describeRequestError } from "@/lib/request-errors";
import { AdminEmpty, AdminErrorPanel, AdminLoading, AdminPage, AdminTabs } from "./AdminPage";
import {
  ADMIN_REVIEW_TABS,
  deleteReview,
  fetchAdminReviews,
  type AdminReview,
  type AdminReviewFilter,
} from "./adminReviews";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

const PREVIEW_CHARS = 400;

export type DeleteReviewAction = (review: AdminReview, reason: string) => Promise<string | null>;

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`${rating} out of 5 stars`} className="inline-flex items-center gap-0.5" role="img">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          aria-hidden="true"
          className={`size-4 ${n <= rating ? "fill-warm text-warm" : "text-line-strong"}`}
          key={n}
        />
      ))}
    </span>
  );
}

function ReviewCard({ review, onDelete }: { review: AdminReview; onDelete: DeleteReviewAction }) {
  const [expanded, setExpanded] = useState(false);
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const long = review.comment.length > PREVIEW_CHARS;
  const text = expanded || !long ? review.comment : `${review.comment.slice(0, PREVIEW_CHARS)}…`;
  const trimmed = reason.trim();

  return (
    <li className="grid gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars rating={review.rating} />
        {review.verified ? <StatusBadge tone="info">Verified stay</StatusBadge> : null}
        <span className="text-label text-muted">{dateFormatter.format(new Date(review.createdAt))}</span>
      </div>
      <p className="m-0 text-label text-muted">
        <span className="font-semibold text-ink">{review.authorName}</span> on{" "}
        <a
          className="font-semibold text-brand-dark no-underline hover:underline"
          href={`/hostels/${encodeURIComponent(review.hostelSlug)}`}
        >
          {review.hostelName}
        </a>
        {review.city ? ` · ${review.city}` : ""}
      </p>
      {review.title ? <p className="m-0 text-body font-semibold text-ink">{review.title}</p> : null}
      <p className="m-0 whitespace-pre-wrap break-words text-body text-ink">{text}</p>
      {long ? (
        <button
          aria-expanded={expanded}
          className="min-h-11 w-fit border-0 bg-transparent p-0 text-label font-semibold text-brand-dark hover:underline"
          onClick={() => setExpanded((open) => !open)}
          type="button"
        >
          {expanded ? "Show less" : "Show full review"}
        </button>
      ) : null}
      {review.ownerReply ? (
        <div className="rounded-lg bg-surface-muted p-3">
          <p className="m-0 text-meta font-semibold uppercase tracking-[0.06em] text-muted">Owner reply</p>
          <p className="m-0 mt-1 whitespace-pre-wrap break-words text-label text-ink">{review.ownerReply}</p>
        </div>
      ) : null}

      {step === "idle" ? (
        <button
          aria-label={`Remove review by ${review.authorName}`}
          className={`${secondaryButtonClassName} w-fit`}
          onClick={() => setStep("confirm")}
          type="button"
        >
          Remove review
        </button>
      ) : (
        <div className="grid gap-2">
          <p className="m-0 text-label text-ink">
            Remove this review? It is deleted for good and the hostel&apos;s rating is recalculated.
          </p>
          <label className="grid gap-1 text-label font-semibold text-ink">
            Reason (kept in the audit log)
            <textarea
              className={fieldClassName}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
              value={reason}
            />
          </label>
          {error ? (
            <p className="m-0 text-label text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              aria-busy={step === "busy"}
              className="btn-danger border-0"
              disabled={step === "busy" || trimmed.length < 3}
              onClick={async () => {
                setStep("busy");
                setError(null);
                const failure = await onDelete(review, trimmed);
                if (failure) {
                  setError(failure);
                  setStep("confirm");
                }
                // On success the page drops this card.
              }}
              type="button"
            >
              <LoadingLabel loading={step === "busy"} loadingText="Removing…">
                Yes, remove it
              </LoadingLabel>
            </button>
            <button
              className={secondaryButtonClassName}
              disabled={step === "busy"}
              onClick={() => setStep("idle")}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export interface AdminReviewsContentProps {
  filter: AdminReviewFilter;
  searchInput: string;
  reviews: AdminReview[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  notice: string | null;
  onFilterChange: (filter: AdminReviewFilter) => void;
  onSearchInputChange: (value: string) => void;
  onSearch: () => void;
  onRetry: () => void;
  onLoadMore: () => void;
  onDelete: DeleteReviewAction;
}

export function AdminReviewsContent({
  filter,
  searchInput,
  reviews,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  notice,
  onFilterChange,
  onSearchInputChange,
  onSearch,
  onRetry,
  onLoadMore,
  onDelete,
}: AdminReviewsContentProps) {
  return (
    <AdminPage
      title="Reviews"
      description="Find and remove reviews that break the rules. Removing one recalculates the hostel's rating and is recorded in the audit log."
    >
      <AdminTabs label="Review filter" onChange={onFilterChange} options={ADMIN_REVIEW_TABS} value={filter} />
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
        role="search"
      >
        <input
          aria-label="Search reviews"
          className={fieldClassName}
          maxLength={100}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Search words, hostel or author"
          type="search"
          value={searchInput}
        />
        <button className={secondaryButtonClassName} type="submit">
          Search
        </button>
      </form>

      {notice ? (
        <p className="m-0 rounded-xl bg-surface-muted px-4 py-3 text-label font-semibold text-ink" role="status">
          {notice}
        </p>
      ) : null}

      {isLoading ? (
        <AdminLoading message="Loading reviews..." />
      ) : loadError ? (
        <AdminErrorPanel message={loadError} onRetry={onRetry} />
      ) : reviews.length === 0 ? (
        <AdminEmpty hint="Try different words or the other filter." title="No reviews match." />
      ) : (
        <>
          <p aria-live="polite" className="m-0 text-label text-muted">
            {total} {total === 1 ? "review" : "reviews"}
          </p>
          <ul className="m-0 grid list-none items-start gap-3 p-0 xl:grid-cols-2">
            {reviews.map((review) => (
              <ReviewCard key={review.id} onDelete={onDelete} review={review} />
            ))}
          </ul>
        </>
      )}

      {moreError ? <AdminErrorPanel message={moreError} /> : null}
      {hasMore ? (
        <button
          aria-busy={isLoadingMore}
          className={`${secondaryButtonClassName} w-full md:w-fit`}
          disabled={isLoadingMore}
          onClick={onLoadMore}
          type="button"
        >
          <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more reviews</LoadingLabel>
        </button>
      ) : null}
    </AdminPage>
  );
}

export function AdminReviewsPage() {
  const [filter, setFilter] = useState<AdminReviewFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    generation.current += 1;
    setIsLoading(true);
    setIsLoadingMore(false);
    setLoadError(null);
    setMoreError(null);
    fetchAdminReviews(filter, search, 1, controller.signal)
      .then((result) => {
        setReviews(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load reviews."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [filter, search, retryCount]);

  const loadMore = useCallback(async () => {
    const started = generation.current;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchAdminReviews(filter, search, page + 1);
      if (started !== generation.current) return;
      setReviews((current) => {
        const seen = new Set(current.map((review) => review.id));
        return [...current, ...result.data.filter((review) => !seen.has(review.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      if (started !== generation.current) return;
      setMoreError(describeRequestError(error, "Could not load more reviews."));
    } finally {
      if (started === generation.current) setIsLoadingMore(false);
    }
  }, [filter, search, page]);

  const remove = useCallback<DeleteReviewAction>(async (review, reason) => {
    const failure = await deleteReview(review.id, reason);
    if (failure) return failure;
    setReviews((current) => current.filter((item) => item.id !== review.id));
    setTotal((current) => Math.max(0, current - 1));
    setNotice(`Removed the review of ${review.hostelName} by ${review.authorName}.`);
    return null;
  }, []);

  return (
    <AdminReviewsContent
      filter={filter}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      notice={notice}
      onDelete={remove}
      onFilterChange={(next) => {
        setNotice(null);
        setFilter(next);
      }}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      onSearch={() => {
        setNotice(null);
        setSearch(searchInput.trim());
      }}
      onSearchInputChange={setSearchInput}
      reviews={reviews}
      searchInput={searchInput}
      total={total}
    />
  );
}

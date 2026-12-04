"use client";

import { PageHeader, InlineLink } from "./ownerUi";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import {
  Field,
  FormSection,
  primaryButtonClassName,
  secondaryButtonClassName,
  fieldClassName,
} from "./ListingFormFields";
import {
  REASON_MAX_LENGTH,
  formatBlockedRange,
  parseBlockedRangesPage,
  parseCreatedRange,
  readBlockedDatesError,
  validateBlockedRange,
  type BlockedRange,
  type BlockedRangeInput,
} from "./ownerBlockedDates";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";

const PAGE_SIZE = 20;

/** Inclusive number of days in a range, or null when a date can't be read. */
function countDays(startDate: string, endDate: string): number | null {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Math.round((end - start) / 86_400_000) + 1;
}

const emptyForm: BlockedRangeInput = { startDate: "", endDate: "", reason: "" };

function RangeRow({
  range,
  isRemoving,
  onRemove,
}: {
  range: BlockedRange;
  isRemoving: boolean;
  onRemove: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const removeButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const rangeLabel = formatBlockedRange(range.startDate, range.endDate);

  // Removing a block reopens those dates to students, so it asks first. The "Remove" button is
  // replaced by the question, so focus moves into it, and back if the owner keeps the block.
  useEffect(() => {
    if (confirming) {
      panelRef.current?.focus();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      removeButtonRef.current?.focus();
    }
  }, [confirming]);

  const days = countDays(range.startDate, range.endDate);
  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
        <div className="min-w-0">
          <p className="m-0 text-body font-semibold text-ink">{rangeLabel}</p>
          <p className="m-0 mt-0.5 text-label text-muted">
            {days ? `${days} ${days === 1 ? "day" : "days"}` : null}
            {days && range.reason ? " · " : null}
            {range.reason ?? null}
          </p>
        </div>
        {confirming ? null : (
          <button
            aria-label={`Remove block ${rangeLabel}`}
            className={`${secondaryButtonClassName} max-sm:w-full`}
            disabled={isRemoving}
            onClick={() => setConfirming(true)}
            ref={removeButtonRef}
            type="button"
          >
            <LoadingLabel loading={isRemoving} loadingText="Removing…">Remove</LoadingLabel>
          </button>
        )}
      </div>
      {confirming ? (
        <div
          aria-label={`Confirm removing block ${rangeLabel}`}
          className="grid gap-3 border-t border-line bg-surface-muted p-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
          ref={panelRef}
          role="group"
          tabIndex={-1}
        >
          <p className="m-0 text-label text-ink">
            Remove this block? Students will be able to choose move-in dates in this range again.
          </p>
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            <button
              className={secondaryButtonClassName}
              disabled={isRemoving}
              onClick={() => onRemove(range.id)}
              type="button"
            >
              <LoadingLabel loading={isRemoving} loadingText="Removing…">Yes, remove block</LoadingLabel>
            </button>
            <button
              className={secondaryButtonClassName}
              disabled={isRemoving}
              onClick={() => {
                restoreFocus.current = true;
                setConfirming(false);
              }}
              type="button"
            >
              Keep block
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export interface OwnerBlockedDatesContentProps {
  listingName: string;
  isLoading: boolean;
  loadError: string | null;
  ranges: BlockedRange[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  moreError: string | null;
  removingId: string | null;
  removeError: string | null;
  form: BlockedRangeInput;
  formError: string | null;
  isSaving: boolean;
  onFormChange: (next: BlockedRangeInput) => void;
  onSubmit: () => void;
  onRemove: (id: string) => void;
  onRetry: () => void;
  onLoadMore: () => void;
  /** Confirmation of the last block or removal. */
  notice?: string | null;
}

export function OwnerBlockedDatesContent({
  listingName,
  isLoading,
  loadError,
  ranges,
  total,
  hasMore,
  isLoadingMore,
  moreError,
  removingId,
  removeError,
  form,
  formError,
  isSaving,
  onFormChange,
  onSubmit,
  onRemove,
  onRetry,
  onLoadMore,
  notice = null,
}: OwnerBlockedDatesContentProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <main id="main-content" className="w-full">
      <InlineLink href="/owner">← Back to dashboard</InlineLink>
      <PageHeader
        description={listingName}
        title="Blocked dates"
      />

      {notice ? (
        <AuthNotice focusOnMount key={notice} tone="success">
          {notice}
        </AuthNotice>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div className="min-w-0 lg:sticky lg:top-24 lg:order-2">
        <FormSection
          description="Students can't book a move-in date inside a blocked range. Existing bookings aren't cancelled."
          title="Block new dates"
        >
          <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
            <div className="grid gap-4 min-[420px]:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Field id="blocked-start" label="From">
                <input
                  className={fieldClassName}
                  id="blocked-start"
                  onChange={(event) =>
                    onFormChange({ ...form, startDate: event.target.value })
                  }
                  type="date"
                  value={form.startDate}
                />
              </Field>
              <Field id="blocked-end" label="To (included)">
                <input
                  className={fieldClassName}
                  id="blocked-end"
                  min={form.startDate || undefined}
                  onChange={(event) =>
                    onFormChange({ ...form, endDate: event.target.value })
                  }
                  type="date"
                  value={form.endDate}
                />
              </Field>
            </div>
            <Field id="blocked-reason" label="Reason (optional)">
              <input
                className={fieldClassName}
                id="blocked-reason"
                maxLength={REASON_MAX_LENGTH}
                onChange={(event) =>
                  onFormChange({ ...form, reason: event.target.value })
                }
                placeholder="For example, repairs"
                type="text"
                value={form.reason}
              />
            </Field>
            {formError ? (
              <p
                className="m-0 rounded-xl border border-danger bg-surface px-4 py-3 text-label text-danger"
                role="alert"
              >
                {formError}
              </p>
            ) : null}
            <div>
              <button
                className={`${primaryButtonClassName} w-full sm:w-auto lg:w-full`}
                disabled={isSaving}
                type="submit"
              >
                <LoadingLabel loading={isSaving} loadingText="Saving…">Block these dates</LoadingLabel>
              </button>
            </div>
          </form>
        </FormSection>
        </div>

        <div className="min-w-0 lg:order-1">
        <FormSection title="Blocked ranges">
          {isLoading ? (
            <LoadingState className="text-muted" message="Loading blocked dates..." />
          ) : loadError ? (
            <div className="rounded-xl border border-danger bg-surface p-4" role="alert">
              <p className="m-0 text-danger">{loadError}</p>
              <button
                className={`${secondaryButtonClassName} mt-3`}
                onClick={onRetry}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : ranges.length === 0 ? (
            <p className="m-0 rounded-xl border border-dashed border-line-strong bg-canvas px-4 py-8 text-center text-body text-muted">
              No blocked dates. Every date is open for booking.
            </p>
          ) : (
            <>
              <p aria-live="polite" className="m-0 text-label text-muted">
                {total} {total === 1 ? "range" : "ranges"}
              </p>
              <ul className="m-0 grid list-none gap-3 p-0">
                {ranges.map((range) => (
                  <RangeRow
                    isRemoving={removingId === range.id}
                    key={range.id}
                    onRemove={onRemove}
                    range={range}
                  />
                ))}
              </ul>
            </>
          )}
          {removeError ? (
            <p
              className="m-0 rounded-xl border border-danger bg-surface px-4 py-3 text-label text-danger"
              role="alert"
            >
              {removeError}
            </p>
          ) : null}
          {moreError ? (
            <p
              className="m-0 rounded-xl border border-danger bg-surface px-4 py-3 text-label text-danger"
              role="alert"
            >
              {moreError}
            </p>
          ) : null}
          {hasMore ? (
            <div className="text-center">
              <button
                className={secondaryButtonClassName}
                disabled={isLoadingMore}
                onClick={onLoadMore}
                type="button"
              >
                <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more</LoadingLabel>
              </button>
            </div>
          ) : null}
        </FormSection>
        </div>
      </div>
    </main>
  );
}

async function fetchRanges(hostelId: string, page: number, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  const response = await fetch(
    `/api/owner/hostels/${encodeURIComponent(hostelId)}/blocked-dates?${params.toString()}`,
    { signal },
  );
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readBlockedDatesError(payload, "Could not load blocked dates."));
  }
  const parsed = parseBlockedRangesPage(payload);
  if (!parsed) throw new Error("Could not load blocked dates.");
  return parsed;
}

export function OwnerBlockedDatesPage({
  hostelId,
  listingName,
}: {
  hostelId: string;
  listingName: string;
}) {
  const [ranges, setRanges] = useState<BlockedRange[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [form, setForm] = useState<BlockedRangeInput>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setMoreError(null);
    fetchRanges(hostelId, 1, controller.signal)
      .then((result) => {
        setRanges(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load blocked dates."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [hostelId, retryCount]);

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchRanges(hostelId, page + 1);
      setRanges((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.data.filter((item) => !seen.has(item.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      setMoreError(
        describeRequestError(error, "Could not load more blocked dates."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [hostelId, page]);

  const submit = useCallback(async () => {
    const validationError = validateBlockedRange(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError(null);
    setNotice(null);
    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/owner/hostels/${encodeURIComponent(hostelId)}/blocked-dates`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            startDate: form.startDate,
            endDate: form.endDate,
            reason: form.reason.trim() || null,
          }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !parseCreatedRange(payload)) {
        setFormError(
          readBlockedDatesError(
            payload,
            "We couldn't block those dates. Please try again.",
          ),
        );
        return;
      }
      setNotice(`Blocked ${formatBlockedRange(form.startDate, form.endDate)}.`);
      setForm(emptyForm);
      // Reload from page 1 so the new range lands in its sorted position.
      setRetryCount((count) => count + 1);
    } catch {
      setFormError("We couldn't block those dates. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }, [form, hostelId]);

  const remove = useCallback(
    async (id: string) => {
      setRemovingId(id);
      setRemoveError(null);
      setNotice(null);
      try {
        const response = await fetch(
          `/api/owner/hostels/${encodeURIComponent(hostelId)}/blocked-dates`,
          {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          },
        );
        if (!response.ok) {
          const payload: unknown = await response.json().catch(() => null);
          setRemoveError(
            readBlockedDatesError(payload, "We couldn't remove that block. Please try again."),
          );
          return;
        }
        const removed = ranges.find((item) => item.id === id);
        if (removed) {
          setNotice(
            `Removed the block on ${formatBlockedRange(removed.startDate, removed.endDate)}.`,
          );
        }
        setRanges((current) => current.filter((item) => item.id !== id));
        setTotal((current) => Math.max(0, current - 1));
      } catch {
        setRemoveError("We couldn't remove that block. Please try again.");
      } finally {
        setRemovingId(null);
      }
    },
    [hostelId, ranges],
  );

  return (
    <OwnerBlockedDatesContent
      form={form}
      formError={formError}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      isSaving={isSaving}
      listingName={listingName}
      loadError={loadError}
      moreError={moreError}
      notice={notice}
      onFormChange={setForm}
      onLoadMore={() => void loadMore()}
      onRemove={(id) => void remove(id)}
      onRetry={() => setRetryCount((count) => count + 1)}
      onSubmit={() => void submit()}
      ranges={ranges}
      removeError={removeError}
      removingId={removingId}
      total={total}
    />
  );
}

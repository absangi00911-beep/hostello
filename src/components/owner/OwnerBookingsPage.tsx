"use client";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { StatusBadge, bookingStatusTone } from "@/components/ui/StatusBadge";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  BOOKING_FILTERS,
  getResponseState,
  parseBookingsPage,
  readActionMessage,
  readBookingsError,
  type BookingStatus,
  type BookingStatusFilter,
  type OwnerBooking,
} from "./ownerBookings";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { EmptyState, FilterTabs, PageHeader, SkeletonBlock } from "./ownerUi";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";

const PAGE_SIZE = 20;

const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

const statusLabel: Record<BookingStatus, string> = {
  PENDING: "Needs response",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export interface BookingNotice {
  tone: "success" | "error";
  text: string;
}

interface BookingCardProps {
  booking: OwnerBooking;
  now: number;
  busy: boolean;
  declining: boolean;
  onConfirm: (id: string) => void;
  onAskDecline: (id: string) => void;
  onCancelDecline: () => void;
  onDecline: (id: string) => void;
}

function BookingCard({
  booking,
  now,
  busy,
  declining,
  onConfirm,
  onAskDecline,
  onCancelDecline,
  onDecline,
}: BookingCardProps) {
  const response = getResponseState(booking, now);
  const { student } = booking;
  const declinePanelRef = useRef<HTMLDivElement>(null);
  const declineButtonRef = useRef<HTMLButtonElement>(null);
  const restoreDeclineFocus = useRef(false);

  // "Decline" is replaced by its confirmation, so move focus into the confirmation, and back to
  // "Decline" if the owner keeps the request.
  useEffect(() => {
    if (declining) {
      declinePanelRef.current?.focus();
    } else if (restoreDeclineFocus.current) {
      restoreDeclineFocus.current = false;
      declineButtonRef.current?.focus();
    }
  }, [declining]);

  const initial = Array.from(student.name.trim())[0]?.toLocaleUpperCase() ?? "?";
  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-start gap-3 p-4 sm:p-5">
        <span
          aria-hidden="true"
          className="grid size-10 flex-none place-items-center rounded-full bg-surface-muted text-label font-bold text-ink"
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="m-0 min-w-0 text-body font-semibold text-ink">
              {student.name}
            </h3>
            <StatusBadge status={booking.status.toLowerCase()} tone={bookingStatusTone[booking.status]}>
              {statusLabel[booking.status]}
            </StatusBadge>
          </div>
          <p className="m-0 mt-0.5 text-label text-muted">
            {booking.hostel.name}
          </p>
        </div>
        <p className="m-0 flex-none text-right">
          <span className="block text-body font-bold tabular-nums text-ink">
            {currencyFormatter.format(booking.total)}
          </span>
          <span className="block text-meta text-muted">paid</span>
        </p>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line bg-canvas/60 px-4 py-3 text-label sm:grid-cols-3 sm:px-5">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-meta text-muted">Stay</dt>
          <dd className="m-0 font-semibold text-ink">
            {dateFormatter.format(new Date(booking.checkIn))} to{" "}
            {dateFormatter.format(new Date(booking.checkOut))}
          </dd>
        </div>
        <div>
          <dt className="text-meta text-muted">Length</dt>
          <dd className="m-0 font-semibold text-ink">
            {booking.months} {booking.months === 1 ? "month" : "months"}
          </dd>
        </div>
        <div>
          <dt className="text-meta text-muted">Guests</dt>
          <dd className="m-0 font-semibold text-ink">
            {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
          </dd>
        </div>
      </dl>

      {student.email || student.phone ? (
        <p className="m-0 flex flex-wrap gap-x-5 border-t border-line px-4 text-label sm:px-5">
          {student.email ? (
            <a
              className="inline-flex min-h-11 min-w-0 items-center break-all font-semibold text-brand-dark hover:underline"
              href={`mailto:${student.email}`}
            >
              {student.email}
            </a>
          ) : null}
          {student.phone ? (
            <a
              className="inline-flex min-h-11 items-center font-semibold text-brand-dark hover:underline"
              href={`tel:${student.phone}`}
            >
              {student.phone}
            </a>
          ) : null}
        </p>
      ) : null}

      {response.kind === "open" ? (
        <p
          className={`m-0 border-t px-4 py-2.5 text-label font-semibold sm:px-5 ${
            response.urgent
              ? "border-danger bg-warn-soft text-danger"
              : "border-line bg-warn-soft text-warn-ink"
          }`}
        >
          {response.label}
        </p>
      ) : null}
      {response.kind === "expired" ? (
        <p className="m-0 border-t border-line bg-surface-muted px-4 py-2.5 text-label text-muted sm:px-5">
          The 24-hour response window has ended. This request is being
          cancelled and the student refunded in full.
        </p>
      ) : null}

      {response.kind === "open" ? (
        declining ? (
          <div
            aria-label={`Confirm declining ${student.name}'s request`}
            className="grid gap-3 border-t border-line bg-surface-muted p-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand sm:px-5"
            ref={declinePanelRef}
            role="group"
            tabIndex={-1}
          >
            <p className="m-0 text-label text-ink">
              Decline this request? {student.name} will be refunded{" "}
              {currencyFormatter.format(booking.total)} in full.
            </p>
            <div className="grid gap-2 sm:flex sm:flex-wrap">
              <button
                className={buttonClassName("danger")}
                disabled={busy}
                onClick={() => onDecline(booking.id)}
                type="button"
              >
                <LoadingLabel loading={busy} loadingText="Declining…">Yes, decline and refund</LoadingLabel>
              </button>
              <button
                className={buttonClassName("secondary")}
                disabled={busy}
                onClick={() => {
                  restoreDeclineFocus.current = true;
                  onCancelDecline();
                }}
                type="button"
              >
                Keep request
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 border-t border-line p-3 sm:flex sm:flex-row-reverse sm:justify-start sm:px-5">
            <button
              className={buttonClassName("primary")}
              disabled={busy}
              onClick={() => onConfirm(booking.id)}
              type="button"
            >
              <LoadingLabel loading={busy} loadingText="Confirming…">Confirm booking</LoadingLabel>
            </button>
            <button
              className={buttonClassName("secondary")}
              disabled={busy}
              onClick={() => onAskDecline(booking.id)}
              ref={declineButtonRef}
              type="button"
            >
              Decline
            </button>
          </div>
        )
      ) : null}
    </li>
  );
}

export interface OwnerBookingsContentProps {
  filter: BookingStatusFilter;
  items: OwnerBooking[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  notice: BookingNotice | null;
  now: number;
  busyId: string | null;
  decliningId: string | null;
  onFilterChange: (filter: BookingStatusFilter) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onConfirm: (id: string) => void;
  onAskDecline: (id: string) => void;
  onCancelDecline: () => void;
  onDecline: (id: string) => void;
}

export function OwnerBookingsContent({
  filter,
  items,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  notice,
  now,
  busyId,
  decliningId,
  onFilterChange,
  onLoadMore,
  onRetry,
  onConfirm,
  onAskDecline,
  onCancelDecline,
  onDecline,
}: OwnerBookingsContentProps) {
  return (
    <main id="main-content" className="w-full">
      <PageHeader
        description="Paid requests for your hostels. Respond within 24 hours or the request is cancelled and the student is refunded."
        title="Bookings"
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <FilterTabs
          label="Filter bookings by status"
          onChange={onFilterChange}
          options={BOOKING_FILTERS}
          value={filter}
        />
        <p aria-live="polite" className="m-0 text-label text-muted">
          {isLoading || loadError
            ? ""
            : `${total} ${total === 1 ? "booking" : "bookings"}`}
        </p>
      </div>

      {notice ? (
        <AuthNotice
          focusOnMount={notice.tone !== "error"}
          key={`${notice.tone}:${notice.text}`}
          tone={notice.tone === "error" ? "error" : "success"}
        >
          {notice.text}
        </AuthNotice>
      ) : null}

      {isLoading ? (
        <>
          <LoadingState className="sr-only" message="Loading bookings..." />
          <div aria-hidden="true" className="grid gap-3 lg:grid-cols-2">
            {[0, 1].map((key) => (
              <div className="grid gap-3 rounded-xl border border-line bg-surface p-5" key={key}>
                <SkeletonBlock className="h-5 w-1/2" />
                <SkeletonBlock className="h-4 w-2/3" />
                <SkeletonBlock className="h-11 w-full" />
              </div>
            ))}
          </div>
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
        <EmptyState>
          {filter === "PENDING"
            ? "No booking requests are waiting for you."
            : filter === "ALL"
              ? "You don't have any paid bookings yet."
              : `No ${BOOKING_FILTERS.find((f) => f.value === filter)?.label.toLowerCase()} bookings.`}
        </EmptyState>
      ) : (
        <ul className="m-0 grid list-none items-start gap-4 p-0 lg:grid-cols-2">
          {items.map((booking) => (
            <BookingCard
              booking={booking}
              busy={busyId === booking.id}
              declining={decliningId === booking.id}
              key={booking.id}
              now={now}
              onAskDecline={onAskDecline}
              onCancelDecline={onCancelDecline}
              onConfirm={onConfirm}
              onDecline={onDecline}
            />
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
            aria-busy={isLoadingMore}
            onClick={onLoadMore}
            type="button"
          >
            <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more</LoadingLabel>
          </button>
        </div>
      ) : null}
    </main>
  );
}

async function fetchBookings(
  filter: BookingStatusFilter,
  page: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  if (filter !== "ALL") params.set("status", filter);
  const response = await fetch(`/api/bookings?${params.toString()}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readBookingsError(payload, "Could not load your bookings."));
  }
  const parsed = parseBookingsPage(payload);
  if (!parsed) throw new Error("Could not load your bookings.");
  return parsed;
}

export function OwnerBookingsPage() {
  const [filter, setFilter] = useState<BookingStatusFilter>("PENDING");
  const [items, setItems] = useState<OwnerBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [notice, setNotice] = useState<BookingNotice | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Keep the response countdowns fresh without re-fetching.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadFirstPage = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(null);
    setMoreError(null);
    setItems([]);
    try {
      const result = await fetchBookings(filter, 1, signal);
      if (signal?.aborted) return;
      setItems(result.data);
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
      setNow(Date.now());
    } catch (error: unknown) {
      if (signal?.aborted) return;
      setLoadError(
        describeRequestError(error, "Could not load your bookings."),
      );
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadFirstPage(controller.signal);
    return () => controller.abort();
  }, [filter, retryCount, loadFirstPage]);

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchBookings(filter, page + 1);
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.data.filter((item) => !seen.has(item.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      setMoreError(
        describeRequestError(error, "Could not load more bookings."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [filter, page]);

  const respond = useCallback(
    async (id: string, action: "confirm" | "decline") => {
      setNotice(null);
      setBusyId(id);
      try {
        const response = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const needsRefresh = response.status === 409 || response.status >= 500;
          setNotice({
            tone: "error",
            text: needsRefresh && response.status >= 500
              ? "We couldn't confirm the booking decision. Refreshing its current status."
              : readBookingsError(payload, "We couldn't update this booking. Please try again."),
          });
          if (needsRefresh) {
            await loadFirstPage();
          }
          return;
        }
        setNotice({
          tone: "success",
          text: readActionMessage(
            payload,
            action === "confirm" ? "Booking confirmed." : "Booking declined.",
          ),
        });
        setDecliningId(null);
        const nextStatus: BookingStatus =
          action === "confirm" ? "CONFIRMED" : "CANCELLED";
        setItems((current) =>
          filter === "ALL"
            ? current.map((item) =>
                item.id === id ? { ...item, status: nextStatus } : item,
              )
            : current.filter((item) => item.id !== id),
        );
        if (filter !== "ALL") setTotal((count) => Math.max(0, count - 1));
      } catch {
        setNotice({
          tone: "error",
          text: "We couldn't confirm the booking decision. Refreshing its current status.",
        });
        await loadFirstPage();
      } finally {
        setBusyId(null);
      }
    },
    [filter, loadFirstPage],
  );

  return (
    <OwnerBookingsContent
      busyId={busyId}
      decliningId={decliningId}
      filter={filter}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      items={items}
      loadError={loadError}
      moreError={moreError}
      notice={notice}
      now={now}
      onAskDecline={setDecliningId}
      onCancelDecline={() => setDecliningId(null)}
      onConfirm={(id) => void respond(id, "confirm")}
      onDecline={(id) => void respond(id, "decline")}
      onFilterChange={(next) => {
        setNotice(null);
        setDecliningId(null);
        setFilter(next);
      }}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      total={total}
    />
  );
}

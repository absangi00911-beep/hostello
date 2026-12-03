"use client";

import { StatusBadge, toneForBookingStatus, toneForPaymentStatus } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { secondaryButtonClassName } from "@/components/owner/ListingFormFields";
import { readAdminError } from "./adminListings";
import {
  ADMIN_BOOKING_STATUSES,
  adminBookingStatusLabel,
  isCurrentAdminBookingsRequest,
  parseAdminBookingsPage,
  settleAdminBookingsPaginationRequest,
  type AdminBooking,
  type AdminBookingStatusFilter,
} from "./adminBookings";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import {
  AdminEmpty,
  AdminErrorPanel,
  AdminLoading,
  AdminPage,
  AdminPanel,
  AdminTabs,
} from "./AdminPage";

const PAGE_SIZE = 25;

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const STATUS_TABS: ReadonlyArray<{
  value: AdminBookingStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "All" },
  ...ADMIN_BOOKING_STATUSES.map((value) => ({
    value,
    label: adminBookingStatusLabel(value),
  })),
];

export interface AdminBookingsContentProps {
  status: AdminBookingStatusFilter;
  bookings: AdminBooking[];
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  onStatusChange: (status: AdminBookingStatusFilter) => void;
  onRetry: () => void;
  onLoadMore: () => void;
}

function stayRange(booking: AdminBooking) {
  return `${dateFormatter.format(new Date(booking.checkIn))} – ${dateFormatter.format(new Date(booking.checkOut))}`;
}

function BookingCard({ booking }: { booking: AdminBooking }) {
  return (
    <li className="rounded-xl border border-line bg-surface">
      <Link
        className="grid gap-3 rounded-xl p-4 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        href={`/admin/bookings/${encodeURIComponent(booking.id)}`}
        aria-label={`View booking at ${booking.hostel.name}`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="m-0 min-w-0 text-body font-semibold text-ink">{booking.hostel.name}</p>
          <p className="m-0 flex-none text-body font-bold tabular-nums text-ink">
            {currencyFormatter.format(booking.total)}
          </p>
        </div>
        <p className="m-0 text-label text-muted">
          {stayRange(booking)} · {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status.toLowerCase()} tone={toneForBookingStatus(booking.status)}>
            {adminBookingStatusLabel(booking.status)}
          </StatusBadge>
          <StatusBadge tone={toneForPaymentStatus(booking.paymentStatus)}>
            {adminBookingStatusLabel(booking.paymentStatus)}
          </StatusBadge>
        </div>
      </Link>
    </li>
  );
}

function BookingsTable({ bookings }: { bookings: AdminBooking[] }) {
  const head = "px-4 py-3 text-left text-meta font-semibold uppercase tracking-[0.06em] text-muted";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-label">
        <caption className="sr-only">Bookings</caption>
        <thead className="bg-surface-muted">
          <tr>
            <th className={head} scope="col">Hostel</th>
            <th className={head} scope="col">Stay</th>
            <th className={`${head} text-right`} scope="col">Guests</th>
            <th className={head} scope="col">Status</th>
            <th className={head} scope="col">Payment</th>
            <th className={`${head} text-right`} scope="col">Total</th>
            <th className={head} scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {bookings.map((booking) => (
            <tr key={booking.id} className="hover:bg-surface-muted/60">
              <th className="px-4 py-3 text-left font-semibold text-ink" scope="row">
                {booking.hostel.name}
              </th>
              <td className="whitespace-nowrap px-4 py-3 text-muted">{stayRange(booking)}</td>
              <td className="px-4 py-3 text-right tabular-nums text-ink">{booking.guests}</td>
              <td className="px-4 py-3">
                <StatusBadge status={booking.status.toLowerCase()} tone={toneForBookingStatus(booking.status)}>
                  {adminBookingStatusLabel(booking.status)}
                </StatusBadge>
              </td>
              <td className="px-4 py-3">
                <StatusBadge tone={toneForPaymentStatus(booking.paymentStatus)}>
                  {adminBookingStatusLabel(booking.paymentStatus)}
                </StatusBadge>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink">
                {currencyFormatter.format(booking.total)}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  className="inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-brand no-underline hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                  href={`/admin/bookings/${encodeURIComponent(booking.id)}`}
                  aria-label={`View booking at ${booking.hostel.name}`}
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminBookingsContent({
  status,
  bookings,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  onStatusChange,
  onRetry,
  onLoadMore,
}: AdminBookingsContentProps) {
  return (
    <AdminPage
      title="Bookings"
      description="Booking and payment status. Student contact details and provider identifiers are never shown here."
    >
      <AdminTabs
        label="Filter bookings"
        onChange={onStatusChange}
        options={STATUS_TABS}
        value={status}
      />

      {isLoading ? (
        <AdminLoading message="Loading bookings..." />
      ) : loadError ? (
        <AdminErrorPanel message={loadError} onRetry={onRetry} />
      ) : bookings.length === 0 ? (
        <AdminEmpty
          hint="Try another status filter."
          title="No bookings to review."
        />
      ) : (
        <>
          <p aria-live="polite" className="m-0 text-label text-muted">
            {bookings.length} {bookings.length === 1 ? "booking" : "bookings"} shown
          </p>
          <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
            {bookings.map((booking) => (
              <BookingCard booking={booking} key={booking.id} />
            ))}
          </ul>
          <AdminPanel className="hidden md:block" flush>
            <BookingsTable bookings={bookings} />
          </AdminPanel>
        </>
      )}

      {moreError ? <AdminErrorPanel message={moreError} /> : null}
      {hasMore ? (
        <button
          className={`${secondaryButtonClassName} w-full md:w-fit`}
          disabled={isLoadingMore}
          aria-busy={isLoadingMore}
          onClick={onLoadMore}
          type="button"
        >
          <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more bookings</LoadingLabel>
        </button>
      ) : null}
    </AdminPage>
  );
}

async function fetchBookings(
  status: AdminBookingStatusFilter,
  page: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  if (status !== "ALL") params.set("status", status);
  const response = await fetch(`/api/bookings?${params.toString()}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readAdminError(payload, "Could not load bookings."));
  }
  const parsed = parseAdminBookingsPage(payload);
  if (!parsed) throw new Error("Could not load bookings.");
  return parsed;
}

export function AdminBookingsPage() {
  const [status, setStatus] = useState<AdminBookingStatusFilter>("ALL");
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const activeStatusRef = useRef(status);
  const activeRequestGenerationRef = useRef(0);

  const handleStatusChange = useCallback((nextStatus: AdminBookingStatusFilter) => {
    if (nextStatus !== activeStatusRef.current) {
      activeStatusRef.current = nextStatus;
      activeRequestGenerationRef.current += 1;
      setIsLoadingMore(false);
    }
    setStatus(nextStatus);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setMoreError(null);
    fetchBookings(status, 1, controller.signal)
      .then((result) => {
        setBookings(result.data);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load bookings."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount, status]);

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    setMoreError(null);
    const requestGeneration = activeRequestGenerationRef.current;
    const isCurrent = () =>
      isCurrentAdminBookingsRequest(
        status,
        activeStatusRef.current,
        requestGeneration,
        activeRequestGenerationRef.current,
      );
    await settleAdminBookingsPaginationRequest(
      fetchBookings(status, page + 1),
      isCurrent,
      {
        onSuccess: (result) => {
          setBookings((current) => {
            const seen = new Set(current.map((booking) => booking.id));
            return [
              ...current,
              ...result.data.filter((booking) => !seen.has(booking.id)),
            ];
          });
          setPage(result.page);
          setHasMore(result.hasMore);
        },
        onError: (error) => {
          setMoreError(
            describeRequestError(error, "Could not load more bookings."),
          );
        },
        onFinally: () => setIsLoadingMore(false),
      },
    );
  }, [page, status]);

  return (
    <AdminBookingsContent
      bookings={bookings}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      onStatusChange={handleStatusChange}
      status={status}
    />
  );
}

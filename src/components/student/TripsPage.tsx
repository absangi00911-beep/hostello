"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FallbackImage } from "@/components/FallbackImage";
import { Calendar, Search } from "@/components/icons/HostelloIcons";
import { hostelCardImageClassName } from "@/components/hostel-card-styles";
import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge, bookingStatusTone } from "@/components/ui/StatusBadge";
import { unpaidHoldNote } from "@/lib/payment-window";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import {
  EmptyPanel,
  FilterChips,
  Notice,
  formatDateRange,
  formatPkr,
  inputClassName,
  type ChipOption,
} from "./kit";
import {
  bookingStatuses,
  describeTripTiming,
  needsPayment,
  parseBookingsPage,
  readApiError,
  tripPhase,
  type BookingsPage,
  type StudentBooking,
  type TripPhase,
} from "./student-data";

type TripFilter = "all" | "upcoming" | "past" | "cancelled";
type TripGroup = "upcoming" | "past" | "cancelled";

const groupOf: Record<TripPhase, TripGroup> = {
  current: "upcoming",
  upcoming: "upcoming",
  pending: "upcoming",
  past: "past",
  cancelled: "cancelled",
};

const groupTitles: Record<TripGroup, string> = {
  upcoming: "Upcoming",
  past: "Past",
  cancelled: "Cancelled",
};

const phaseRank: Record<TripPhase, number> = {
  current: 0,
  upcoming: 1,
  pending: 2,
  past: 3,
  cancelled: 4,
};

async function loadBookings(page: number, signal?: AbortSignal): Promise<BookingsPage> {
  const response = await fetch(`/api/bookings?page=${page}&limit=20`, { signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new Error(readApiError(payload) ?? "Could not load your trips.");
  }

  const result = parseBookingsPage(payload);
  if (!result || result.page !== page) {
    throw new Error("The trips response was invalid. Please try again.");
  }
  return result;
}

/** Upcoming first (soonest on top), then past (latest on top), cancelled last. */
function compareTrips(now: number) {
  return (a: StudentBooking, b: StudentBooking) => {
    const phaseA = tripPhase(a, now);
    const phaseB = tripPhase(b, now);
    if (phaseRank[phaseA] !== phaseRank[phaseB]) return phaseRank[phaseA] - phaseRank[phaseB];
    const direction = groupOf[phaseA] === "upcoming" ? 1 : -1;
    return direction * (Date.parse(a.checkIn) - Date.parse(b.checkIn));
  };
}

function TripsLoading() {
  return (
    <section aria-busy="true" className="grid gap-3" role="status">
      <p className="sr-only">Loading trips...</p>
      {[0, 1, 2].map((item) => (
        <div
          aria-hidden="true"
          className="flex gap-3 rounded-xl border border-line bg-surface p-3 sm:gap-4 sm:p-4"
          key={item}
        >
          <Skeleton className="h-24 w-24 flex-none rounded-lg sm:h-28 sm:w-40" />
          <div className="grid flex-1 content-start gap-2.5">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </section>
  );
}

function TripCard({ booking, now }: { booking: StudentBooking; now: number }) {
  const timing = describeTripTiming(booking, now);
  const due = needsPayment(booking);
  const holdNote = unpaidHoldNote(booking.status, booking.paymentStatus ?? "");
  const href = `/bookings/${encodeURIComponent(booking.id)}`;

  return (
    <li className="relative flex gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-line-strong motion-reduce:transition-none sm:gap-4 sm:p-4">
      <div className="relative h-24 w-24 flex-none overflow-hidden rounded-lg bg-brand-soft sm:h-32 sm:w-44">
        <FallbackImage
          alt=""
          className={hostelCardImageClassName}
          fallback={<span className="flex size-full bg-brand-soft" />}
          fill
          sizes="(max-width: 640px) 96px, 176px"
          src={booking.hostel.coverImage}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusBadge status={booking.status.toLowerCase()} tone={bookingStatusTone[booking.status]}>
            {bookingStatuses[booking.status]}
          </StatusBadge>
          {due ? (
            <StatusBadge tone="warning">
              {booking.paymentStatus === "FAILED" ? "Payment failed" : "Payment due"}
            </StatusBadge>
          ) : null}
          {timing ? <span className="text-meta text-muted">{timing}</span> : null}
        </div>
        {due && holdNote ? (
          <p className="m-0 mt-1.5 text-label leading-5 text-warn-ink">{holdNote}</p>
        ) : null}
        <h3 className="m-0 mt-1.5 text-body leading-snug font-semibold text-ink">
          <Link
            className="text-inherit no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            href={href}
          >
            {booking.hostel.name}
          </Link>
        </h3>
        <p className="m-0 text-label text-muted">{booking.hostel.city}</p>
        <p className="m-0 mt-1 text-label text-ink">
          <time dateTime={booking.checkIn}>{formatDateRange(booking.checkIn, booking.checkOut).split(" – ")[0]}</time>
          <span aria-hidden="true"> – </span>
          <time dateTime={booking.checkOut}>{formatDateRange(booking.checkIn, booking.checkOut).split(" – ")[1]}</time>
          {typeof booking.total === "number" ? (
            <span className="text-muted"> · {formatPkr(booking.total)}</span>
          ) : null}
        </p>
        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
          {due ? (
            <Link className={`${buttonClassName("primary")} min-h-11 px-4`} href={href}>
              {booking.paymentStatus === "FAILED" ? "Retry payment" : "Pay now"}
            </Link>
          ) : (
            <Link className={buttonClassName("link")} href={href}>
              View booking
            </Link>
          )}
          <Link className={`${buttonClassName("link")} text-muted`} href={`/hostels/${booking.hostel.slug}`}>
            Hostel page
          </Link>
        </div>
      </div>
    </li>
  );
}

export function TripsPageContent({
  bookings,
  error,
  hasMore,
  isLoading,
  isLoadingMore,
  now,
  onLoadMore,
  onRetry,
}: {
  bookings: StudentBooking[];
  error: string | null;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  /** Fixed clock for tests; defaults to the current time. */
  now?: number;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const [filter, setFilter] = useState<TripFilter>("all");
  const [query, setQuery] = useState("");
  const [defaultClock] = useState(() => Date.now());
  const clock = now ?? defaultClock;

  const grouped = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? bookings.filter((booking) =>
          `${booking.hostel.name} ${booking.hostel.city}`.toLowerCase().includes(needle),
        )
      : bookings;
    const result: Record<TripGroup, StudentBooking[]> = { upcoming: [], past: [], cancelled: [] };
    for (const booking of [...matching].sort(compareTrips(clock))) {
      result[groupOf[tripPhase(booking, clock)]].push(booking);
    }
    return result;
  }, [bookings, query, clock]);

  const options: ChipOption<TripFilter>[] = [
    { value: "all", label: "All", count: bookings.length },
    { value: "upcoming", label: "Upcoming", count: grouped.upcoming.length },
    { value: "past", label: "Past", count: grouped.past.length },
    { value: "cancelled", label: "Cancelled", count: grouped.cancelled.length },
  ];
  const visibleGroups = (Object.keys(groupTitles) as TripGroup[]).filter(
    (group) => (filter === "all" || filter === group) && grouped[group].length > 0,
  );

  if (isLoading) return <TripsLoading />;
  if (error && bookings.length === 0) return <LoadErrorPanel message={error} onRetry={onRetry} />;

  if (bookings.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <EmptyPanel
          actions={
            <Link className={buttonClassName("primary")} href="/">
              Explore hostels
            </Link>
          }
          body="Your hostel bookings will appear here."
          icon={Calendar}
          title="No trips yet"
        />
      </div>
    );
  }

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

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterChips label="Filter trips" onChange={setFilter} options={options} value={filter} />
        <div className="relative md:w-72">
          <label className="sr-only" htmlFor="trip-search">
            Search trips
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            size={17}
          />
          <input
            autoComplete="off"
            className={`${inputClassName} pl-9`}
            id="trip-search"
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search hostel or city"
            type="search"
            value={query}
          />
        </div>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyPanel
            actions={
              query ? (
                <button
                  className="btn-secondary inline-flex min-h-11 items-center rounded-lg border border-control-border bg-surface px-4 text-label font-semibold text-ink"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                  type="button"
                >
                  Clear search
                </button>
              ) : undefined
            }
            body={
              query
                ? hasMore
                  ? "Only trips already loaded are searched. Show more below to include older ones."
                  : "Try a different hostel name or city."
                : "Nothing in this view right now."
            }
            icon={Calendar}
            title={
              query
                ? `No trips match "${query.trim()}"`
                : filter === "upcoming"
                  ? "No upcoming stays"
                  : filter === "past"
                    ? "No past stays yet"
                    : "No cancelled bookings"
            }
          />
        </div>
      ) : (
        visibleGroups.map((group) => (
          <section aria-labelledby={`trips-${group}`} key={group}>
            {filter === "all" && visibleGroups.length > 1 ? (
              <h2 className="m-0 mb-2.5 text-label font-semibold text-muted" id={`trips-${group}`}>
                {groupTitles[group]}
                <span className="ml-1.5 tabular-nums">{grouped[group].length}</span>
              </h2>
            ) : (
              <h2 className="sr-only" id={`trips-${group}`}>
                {groupTitles[group]} trips
              </h2>
            )}
            <ul className="m-0 grid list-none gap-3 p-0">
              {grouped[group].map((booking) => (
                <TripCard booking={booking} key={booking.id} now={clock} />
              ))}
            </ul>
          </section>
        ))
      )}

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

export function TripsPage() {
  const [bookings, setBookings] = useState<StudentBooking[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void loadBookings(1, controller.signal)
      .then((result) => {
        setBookings(result.data);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeRequestError(cause, "Could not load your trips. Please try again."));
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
      const result = await loadBookings(page + 1);
      setBookings((current) => [...current, ...result.data]);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (cause) {
      setError(describeRequestError(cause, "Could not load more trips. Please try again."));
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <TripsPageContent
      bookings={bookings}
      error={error}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  );
}

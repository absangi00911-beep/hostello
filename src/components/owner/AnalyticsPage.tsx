"use client";

import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import { useEffect, useState } from "react";
import { Panel, PageHeader, SkeletonBlock, Stat, StatStrip } from "./ownerUi";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingState } from "@/components/ui/LoadingState";

export interface AnalyticsData {
  totalViews: number;
  totalRequests: number;
  confirmedBookings: number;
  conversionRate: number;
  totalRevenue: number;
  byMonth: Array<{
    key: string;
    label: string;
    bookings: number;
    revenue: number;
  }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseAnalytics(value: unknown): AnalyticsData | null {
  if (
    !isRecord(value) ||
    typeof value.totalViews !== "number" ||
    typeof value.totalRequests !== "number" ||
    typeof value.confirmedBookings !== "number" ||
    typeof value.conversionRate !== "number" ||
    typeof value.totalRevenue !== "number" ||
    !Array.isArray(value.byMonth)
  ) {
    return null;
  }

  const byMonth = value.byMonth.map((month: unknown) => {
    if (
      !isRecord(month) ||
      typeof month.key !== "string" ||
      typeof month.label !== "string" ||
      typeof month.bookings !== "number" ||
      typeof month.revenue !== "number"
    ) {
      return null;
    }
    return {
      key: month.key,
      label: month.label,
      bookings: month.bookings,
      revenue: month.revenue,
    };
  });

  if (byMonth.some((m) => m === null)) {
    return null;
  }

  return {
    totalViews: value.totalViews,
    totalRequests: value.totalRequests,
    confirmedBookings: value.confirmedBookings,
    conversionRate: value.conversionRate,
    totalRevenue: value.totalRevenue,
    byMonth: byMonth as AnalyticsData["byMonth"],
  };
}

function readApiError(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : null;
}

export async function loadAnalytics(signal: AbortSignal): Promise<AnalyticsData> {
  const response = await fetch("/api/owner/analytics", { signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new Error(readApiError(payload) ?? "Could not load analytics data.");
  }

  const analytics = parseAnalytics(payload);
  if (!analytics) {
    throw new Error("The analytics response was invalid. Please try again.");
  }

  return analytics;
}

const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const compactCurrency = new Intl.NumberFormat("en-PK", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const numberFormatter = new Intl.NumberFormat("en-PK");

function MonthlyChart({
  data,
}: {
  data: AnalyticsData["byMonth"];
}) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 0);
  const maxBookings = Math.max(...data.map((d) => d.bookings), 1);
  const hasActivity = data.some((d) => d.bookings > 0 || d.revenue > 0);
  // Bars show revenue when there is any, otherwise bookings, so a month is never an empty bar.
  const useRevenue = maxRevenue > 0;

  return (
    <Panel
      description={
        hasActivity
          ? useRevenue
            ? "Revenue for each of the last months. The latest month is highlighted."
            : "Bookings for each of the last months. The latest month is highlighted."
          : "No bookings or revenue in this period yet."
      }
      id="monthly-performance"
      title="Monthly performance"
    >
      {hasActivity ? (
        <div className="grid gap-6">
          <div aria-hidden="true" className="-mx-1 overflow-x-auto px-1 pb-1">
            <div
              className="flex h-48 min-w-[20rem] items-end gap-2 sm:gap-3 md:h-56"
              style={{ minWidth: `${Math.max(data.length, 4) * 3.25}rem` }}
            >
              {data.map((month, index) => {
                const ratio = useRevenue
                  ? month.revenue / maxRevenue
                  : month.bookings / maxBookings;
                const latest = index === data.length - 1;
                return (
                  <div className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2" key={month.key}>
                    <span className="truncate text-center text-meta font-semibold tabular-nums text-muted">
                      {useRevenue
                        ? compactCurrency.format(month.revenue)
                        : numberFormatter.format(month.bookings)}
                    </span>
                    <div className="flex min-h-0 flex-1 items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-500 ease-out motion-reduce:transition-none ${
                          latest ? "bg-brand" : "bg-line-strong"
                        }`}
                        style={{ height: `${Math.max(ratio * 100, month.revenue || month.bookings ? 3 : 0.5)}%` }}
                      />
                    </div>
                    <span className="truncate text-center text-meta font-medium text-muted">
                      {month.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="-mx-4 overflow-x-auto sm:-mx-5">
            <table className="w-full min-w-[20rem] border-collapse text-left text-label">
              <caption className="sr-only">Bookings and revenue by month</caption>
              <thead>
                <tr className="border-y border-line bg-canvas text-muted">
                  <th className="px-4 py-2.5 font-semibold sm:px-5" scope="col">
                    Month
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold" scope="col">
                    Bookings
                  </th>
                  <th className="px-4 py-2.5 text-right font-semibold sm:px-5" scope="col">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((month) => (
                  <tr className="border-b border-line last:border-b-0" key={month.key}>
                    <th className="px-4 py-3 font-medium text-ink sm:px-5" scope="row">
                      {month.label}
                    </th>
                    <td className="px-3 py-3 text-right tabular-nums text-ink">
                      {numberFormatter.format(month.bookings)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink sm:px-5">
                      {currencyFormatter.format(month.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </Panel>
  );
}

function AnalyticsSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <div className="bg-surface px-5 py-4" key={key}>
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="mt-3 h-7 w-24" />
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-72 w-full rounded-xl" />
    </div>
  );
}

export function AnalyticsPageContent({
  analytics,
  error,
  isLoading,
  onRetry,
}: {
  analytics: AnalyticsData | null;
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
}) {
  return (
    <main id="main-content" className="w-full">
      <PageHeader
        description="Track your hostel performance and revenue."
        title="Analytics"
      />

      {isLoading ? (
        <section aria-busy="true" role="status">
          <LoadingState announce={false} className="sr-only" message="Loading analytics..." />
          <AnalyticsSkeleton />
        </section>
      ) : error ? (
        <LoadErrorPanel message={error} onRetry={onRetry} />
      ) : analytics ? (
        <div className="grid gap-4 md:gap-6">
          <StatStrip label="Key metrics">
            <Stat label="Total views" value={numberFormatter.format(analytics.totalViews)} />
            <Stat label="Booking requests" value={numberFormatter.format(analytics.totalRequests)} />
            <Stat label="Confirmed bookings" value={numberFormatter.format(analytics.confirmedBookings)} />
            <Stat
              hint="Requests that became bookings"
              label="Conversion rate"
              value={`${analytics.conversionRate.toFixed(1)}%`}
            />
          </StatStrip>

          <section
            aria-label="Total revenue"
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-xl border border-line bg-surface px-4 py-4 sm:px-5"
          >
            <p className="m-0 text-label font-medium text-muted">Total revenue</p>
            <p className="m-0 text-[1.75rem] font-bold tabular-nums tracking-[-0.02em] text-ink md:text-[2rem]">
              {currencyFormatter.format(analytics.totalRevenue)}
            </p>
          </section>

          <MonthlyChart data={analytics.byMonth} />
        </div>
      ) : (
        <LoadErrorPanel
          message="Could not load analytics data. Please try again."
          onRetry={onRetry}
        />
      )}
    </main>
  );
}

export function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void loadAnalytics(controller.signal)
      .then(setAnalytics)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            describeRequestError(cause, "Could not load analytics data. Please try again."),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  return (
    <AnalyticsPageContent
      analytics={analytics}
      error={error}
      isLoading={isLoading}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  );
}

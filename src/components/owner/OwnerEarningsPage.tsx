"use client";

import { PageHeader, SkeletonBlock } from "./ownerUi";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { useCallback, useEffect, useState } from "react";
import { BankDetailsCard } from "./BankDetailsCard";
import { FormSection, secondaryButtonClassName } from "./ListingFormFields";
import {
  PAYOUT_STATUS_LABELS,
  parseEarnings,
  readEarningsError,
  type BankDetails,
  type OwnerPayout,
  type PayoutStatus,
} from "./ownerEarnings";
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

const payoutStatusTone: Record<PayoutStatus, StatusTone> = {
  PENDING: "warning",
  APPROVED: "warning",
  PAID: "info",
  CANCELLED: "neutral",
};

function PayoutRow({ payout }: { payout: OwnerPayout }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="m-0 text-body font-semibold tabular-nums text-ink">
          {currencyFormatter.format(payout.amount)}
        </p>
        <p className="m-0 mt-0.5 text-label text-muted">
          Batch created {dateFormatter.format(new Date(payout.createdAt))}
          {payout.status === "PAID" && payout.paidAt
            ? ` · paid ${dateFormatter.format(new Date(payout.paidAt))}`
            : ""}
        </p>
        {payout.reference ? (
          <p className="m-0 mt-0.5 break-all text-label text-muted">
            Reference: <span className="text-ink">{payout.reference}</span>
          </p>
        ) : null}
      </div>
      <StatusBadge tone={payoutStatusTone[payout.status]}>
        {PAYOUT_STATUS_LABELS[payout.status]}
      </StatusBadge>
    </li>
  );
}

export interface OwnerEarningsContentProps {
  isLoading: boolean;
  loadError: string | null;
  pendingBalance: number;
  hasBankDetails: boolean;
  bankDetails: BankDetails | null;
  payouts: OwnerPayout[];
  payoutTotal: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  moreError: string | null;
  onRetry: () => void;
  onLoadMore: () => void;
  onBankSaved: (details: BankDetails) => void;
}

export function OwnerEarningsContent({
  isLoading,
  loadError,
  pendingBalance,
  hasBankDetails,
  bankDetails,
  payouts,
  payoutTotal,
  hasMore,
  isLoadingMore,
  moreError,
  onRetry,
  onLoadMore,
  onBankSaved,
}: OwnerEarningsContentProps) {
  return (
    <main id="main-content" className="w-full">
      <PageHeader
        description="Payouts are sent in batches by the HostelLo team after a stay ends."
        title="Earnings"
      />

      {isLoading ? (
        <>
          <LoadingState className="sr-only" message="Loading earnings..." />
          <div aria-hidden="true" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <SkeletonBlock className="h-40 w-full rounded-xl" />
            <SkeletonBlock className="h-64 w-full rounded-xl lg:row-span-2 lg:col-start-2 lg:row-start-1" />
            <SkeletonBlock className="h-48 w-full rounded-xl" />
          </div>
        </>
      ) : loadError ? (
        <div className="rounded-xl border border-danger bg-surface p-5" role="alert">
          <p className="m-0 text-danger">{loadError}</p>
          <button
            className={`${secondaryButtonClassName} mt-3`}
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="grid min-w-0 gap-4 md:gap-6">
            <section
              aria-labelledby="ready-for-payout"
              className="grid gap-1 rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <h2
                className="m-0 text-label font-semibold text-muted"
                id="ready-for-payout"
              >
                Ready for payout
              </h2>
              <p className="m-0 text-[2.25rem] font-bold leading-tight tabular-nums tracking-[-0.03em] text-ink md:text-[2.75rem]">
                {currencyFormatter.format(pendingBalance)}
              </p>
              <p className="m-0 max-w-prose text-label text-muted">
                Confirmed, paid stays that have ended and aren&apos;t in a payout
                batch yet.
              </p>
              {pendingBalance > 0 && !hasBankDetails ? (
                <p
                  className="m-0 mt-3 rounded-lg border border-line bg-warn-soft px-3 py-2.5 text-label text-warn-ink"
                  role="note"
                >
                  Add your bank details below so we can send this to you.
                </p>
              ) : null}
            </section>

            <FormSection title="Payout history">
              {payouts.length === 0 ? (
                <p className="m-0 text-body text-muted">
                  No payouts yet. They appear here once a batch is created for you.
                </p>
              ) : (
                <>
                  <p aria-live="polite" className="m-0 text-label text-muted">
                    {payoutTotal} {payoutTotal === 1 ? "payout" : "payouts"}
                  </p>
                  <ul className="m-0 list-none divide-y divide-line p-0">
                    {payouts.map((payout) => (
                      <PayoutRow key={payout.id} payout={payout} />
                    ))}
                  </ul>
                </>
              )}
              {moreError ? (
                <p
                  className="m-0 rounded-lg border border-danger px-4 py-3 text-label text-danger"
                  role="alert"
                >
                  {moreError}
                </p>
              ) : null}
              {hasMore ? (
                <div className="flex justify-center">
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

          <div className="min-w-0 lg:sticky lg:top-24">
            <BankDetailsCard details={bankDetails} onSaved={onBankSaved} />
          </div>
        </div>
      )}
    </main>
  );
}

async function fetchEarnings(page: number, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  const response = await fetch(`/api/owner/earnings?${params.toString()}`, {
    signal,
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readEarningsError(payload, "Could not load your earnings."));
  }
  const parsed = parseEarnings(payload);
  if (!parsed) throw new Error("Could not load your earnings.");
  return parsed;
}

export function OwnerEarningsPage() {
  const [pendingBalance, setPendingBalance] = useState(0);
  const [hasBankDetails, setHasBankDetails] = useState(false);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [payouts, setPayouts] = useState<OwnerPayout[]>([]);
  const [payoutTotal, setPayoutTotal] = useState(0);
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
    fetchEarnings(1, controller.signal)
      .then((result) => {
        setPendingBalance(result.pendingBalance);
        setHasBankDetails(result.hasBankDetails);
        setBankDetails(result.bankDetails);
        setPayouts(result.payouts);
        setPayoutTotal(result.payoutTotal);
        setPage(result.payoutPage);
        setHasMore(result.payoutHasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load your earnings."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount]);

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchEarnings(page + 1);
      setPayouts((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.payouts.filter((item) => !seen.has(item.id))];
      });
      setPayoutTotal(result.payoutTotal);
      setPage(result.payoutPage);
      setHasMore(result.payoutHasMore);
    } catch (error) {
      setMoreError(
        describeRequestError(error, "Could not load more payouts."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [page]);

  return (
    <OwnerEarningsContent
      bankDetails={bankDetails}
      hasBankDetails={hasBankDetails}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      onBankSaved={(details) => {
        setBankDetails(details);
        setHasBankDetails(true);
      }}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      payoutTotal={payoutTotal}
      payouts={payouts}
      pendingBalance={pendingBalance}
    />
  );
}

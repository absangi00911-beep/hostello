"use client";

import { ArrowUpRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { describeRequestError } from "@/lib/request-errors";
import { useAdminSummary } from "./AdminShell";
import {
  AdminErrorPanel,
  AdminLoading,
  AdminPage,
  AdminPanel,
} from "./AdminPage";
import {
  CRON_STATUS_LABEL,
  fetchCronHealth,
  type CronCheckStatus,
  type CronHealth,
} from "./adminHealth";
import {
  parseAdminListingStats,
  readAdminError,
  type AdminListingStats,
} from "./adminListings";
import type { AdminSummary } from "./adminSummary";

interface QueueRow {
  href: string;
  label: string;
  why: string;
  count: number;
  /** Money and payment-integrity queues outrank moderation. */
  urgent: boolean;
}

function buildQueue(summary: AdminSummary, allowedHrefs: readonly string[] | null | undefined): QueueRow[] {
  const rows: QueueRow[] = [
    {
      href: "/admin/refunds",
      label: "Refunds with an uncertain outcome",
      why: "The provider did not confirm. Check before the student is told anything.",
      count: summary.uncertainRefunds,
      urgent: true,
    },
    {
      href: "/admin/payment-events",
      label: "Payment events needing action",
      why: "Retryable or reconciliation-required webhooks.",
      count: summary.openPaymentEvents,
      urgent: true,
    },
    {
      href: "/admin/follow-ups",
      label: "Follow-ups stuck on a person",
      why: `${summary.blockedDeletions} blocked account deletions, ${summary.deadPaymentEmails} payment emails that never sent.`,
      count: summary.blockedDeletions + summary.deadPaymentEmails,
      urgent: false,
    },
    {
      href: "/admin/payouts",
      label: "Payout batches waiting",
      why: `${summary.payoutsAwaitingApproval} to approve, ${summary.payoutsAwaitingTransfer} approved and awaiting transfer.`,
      count: summary.payoutsAwaitingApproval + summary.payoutsAwaitingTransfer,
      urgent: false,
    },
    {
      href: "/admin/listings",
      label: "Listings pending review",
      why: "Owners cannot go live until these are decided.",
      count: summary.pendingListings,
      urgent: false,
    },
    {
      href: "/admin/verifications",
      label: "Student verifications pending",
      why: "Students are waiting on a decision.",
      count: summary.pendingVerifications,
      urgent: false,
    },
    {
      href: "/admin/roommate-reports",
      label: "Roommate posts with reports",
      why: "Posts reported by other students.",
      count: summary.reportedRoommatePosts,
      urgent: false,
    },
  ];
  // Only queues this admin's tier can actually open, so no row ever links to a page they cannot use.
  return rows.filter((row) => row.count > 0 && (!allowedHrefs || allowedHrefs.includes(row.href)));
}

function AttentionPanel({
  summary,
  summaryError,
  allowedHrefs,
}: {
  summary: AdminSummary | null | undefined;
  summaryError: string | null | undefined;
  allowedHrefs: readonly string[] | null | undefined;
}) {
  if (summaryError && !summary) {
    return <AdminErrorPanel message={summaryError} />;
  }
  if (!summary) return <AdminLoading message="Loading queues..." />;

  const queue = buildQueue(summary, allowedHrefs);
  if (queue.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-5">
        <CircleCheck aria-hidden="true" className="size-6 flex-none text-brand" />
        <div>
          <p className="m-0 text-body font-semibold text-ink">Nothing is waiting on you.</p>
          <p className="m-0 text-label text-muted">Every queue is empty.</p>
        </div>
      </div>
    );
  }

  return (
    <AdminPanel flush>
      <ul className="m-0 list-none divide-y divide-line p-0">
        {queue.map((row) => (
          <li key={row.href}>
            <Link
              href={row.href}
              className="group grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 no-underline hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand md:px-5"
            >
              <span
                className={`grid min-w-10 place-items-center rounded-lg px-2 py-1 text-title font-bold tabular-nums ${
                  row.urgent ? "bg-warn-soft text-danger" : "bg-surface-muted text-ink"
                }`}
              >
                {row.count}
              </span>
              <span className="min-w-0">
                <span className="block text-body font-semibold text-ink">{row.label}</span>
                <span className="block text-label text-muted">{row.why}</span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-5 text-muted transition-colors group-hover:text-ink"
              />
            </Link>
          </li>
        ))}
      </ul>
    </AdminPanel>
  );
}

function StatCard({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: number;
  note?: string;
  /** Where to act on this number. Only set when that page lists exactly these items. */
  href?: string;
}) {
  return (
    <div
      className={`relative grid gap-1 rounded-xl border border-line bg-surface p-4 ${
        href
          ? "transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand hover:border-brand"
          : ""
      }`}
    >
      <dt className="text-label font-semibold text-muted">
        {href ? (
          <Link
            className="text-brand-dark no-underline after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none"
            href={href}
          >
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="m-0 text-headline font-bold tabular-nums tracking-[-0.03em] text-ink">
        {value}
      </dd>
      {note ? <dd className="m-0 text-label text-muted">{note}</dd> : null}
    </div>
  );
}

const cronTone: Record<CronCheckStatus, StatusTone> = {
  ok: "neutral",
  stale: "warning",
  error: "danger",
  never_run: "warning",
};

function HealthPanel({
  health,
  healthError,
}: {
  health: CronHealth | null | undefined;
  healthError: string | null | undefined;
}) {
  if (healthError && !health) return <AdminErrorPanel message={healthError} />;
  if (!health) return <AdminLoading message="Checking background jobs..." />;

  const problems = health.crons.filter((cron) => cron.status !== "ok");
  return (
    <AdminPanel
      title="Background jobs"
      action={
        <StatusBadge tone={problems.length === 0 ? "info" : "danger"}>
          {problems.length === 0
            ? "All running"
            : `${problems.length} of ${health.crons.length} need attention`}
        </StatusBadge>
      }
      flush
    >
      {problems.length === 0 ? (
        <p className="m-0 px-4 py-4 text-label text-muted md:px-5">
          All {health.crons.length} scheduled jobs ran on time.
        </p>
      ) : (
        <ul className="m-0 list-none divide-y divide-line p-0">
          {problems.map((cron) => (
            <li
              key={cron.name}
              className="flex items-center justify-between gap-3 px-4 py-3 md:px-5"
            >
              <span className="min-w-0 text-label font-semibold text-ink">{cron.label}</span>
              <StatusBadge tone={cronTone[cron.status]}>{CRON_STATUS_LABEL[cron.status]}</StatusBadge>
            </li>
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}

export interface AdminOverviewContentProps {
  isLoading: boolean;
  loadError: string | null;
  stats: AdminListingStats | null;
  onRetry: () => void;
  summary?: AdminSummary | null;
  summaryError?: string | null;
  health?: CronHealth | null;
  healthError?: string | null;
  /** Screens this admin may open. Leave out for no restriction. */
  allowedHrefs?: readonly string[] | null;
}

export function AdminOverviewContent({
  isLoading,
  loadError,
  stats,
  onRetry,
  summary,
  summaryError,
  health,
  healthError,
  allowedHrefs,
}: AdminOverviewContentProps) {
  const showListingStats = !allowedHrefs || allowedHrefs.includes("/admin/listings");
  return (
    <AdminPage
      title="Overview"
      description="What needs a decision, and whether the platform is healthy."
    >
      <section aria-labelledby="needs-attention" className="grid gap-3">
        <h2 className="m-0 text-title font-bold text-ink" id="needs-attention">
          Needs attention
        </h2>
        <AttentionPanel allowedHrefs={allowedHrefs} summary={summary} summaryError={summaryError} />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {showListingStats ? (
        <section aria-labelledby="listing-statistics" className="grid gap-3" id="listing-statistics">
          <h2 className="m-0 text-title font-bold text-ink">Listing statistics</h2>
          {isLoading ? (
            <AdminLoading message="Loading overview..." />
          ) : loadError || !stats ? (
            <AdminErrorPanel message={loadError ?? "Could not load the overview."} onRetry={onRetry} />
          ) : (
            <dl className="m-0 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
              <StatCard label="Total listings" value={stats.totalListings} />
              <StatCard href="/admin/listings" label="Pending review" value={stats.pendingApproval} />
              <StatCard
                href="/admin/listings"
                label="Incomplete"
                note={`Pending, completeness under ${stats.flaggedThreshold}%`}
                value={stats.flaggedCount}
              />
              <StatCard
                label="Newly live"
                note={`Last ${stats.newlyPublishedWindowDays} days`}
                value={stats.newlyPublished}
              />
            </dl>
          )}
        </section>
        ) : (
          <span />
        )}
        <HealthPanel health={health} healthError={healthError} />
      </div>
    </AdminPage>
  );
}

export function AdminOverviewPage() {
  const { summary, error: summaryError, allowedHrefs } = useAdminSummary();
  const canSeeListingStats = !allowedHrefs || allowedHrefs.includes("/admin/listings");
  const [stats, setStats] = useState<AdminListingStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [health, setHealth] = useState<CronHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  useEffect(() => {
    if (!canSeeListingStats) {
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    fetch("/api/admin/listings/stats", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(readAdminError(payload, "Could not load the overview."));
        }
        const parsed = parseAdminListingStats(payload);
        if (!parsed) throw new Error("Could not load the overview.");
        setStats(parsed);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load the overview."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount, canSeeListingStats]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCronHealth(controller.signal)
      .then(setHealth)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setHealthError(describeRequestError(error, "Could not load job health."));
      });
    return () => controller.abort();
  }, []);

  return (
    <AdminOverviewContent
      allowedHrefs={allowedHrefs}
      health={health}
      healthError={healthError}
      isLoading={isLoading}
      loadError={loadError}
      onRetry={() => setRetryCount((count) => count + 1)}
      stats={stats}
      summary={summary}
      summaryError={summaryError}
    />
  );
}

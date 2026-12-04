"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { describeRequestError } from "@/lib/request-errors";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AdminEmpty, AdminErrorPanel, AdminLoading, AdminPage, AdminPanel } from "./AdminPage";
import {
  deadEmailLabel,
  deletionBlockInfo,
  fetchAdminFollowUps,
  latePaymentLabel,
  type AdminFollowUps,
} from "./adminFollowUps";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});
const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

function daysAgo(iso: string, now: number) {
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
  return days === 0 ? "today" : days === 1 ? "1 day ago" : `${days} days ago`;
}

const rowClass = "grid gap-1 px-4 py-3 md:px-5";

export interface AdminFollowUpsContentProps {
  data: AdminFollowUps | null;
  isLoading: boolean;
  loadError: string | null;
  onRetry: () => void;
  /** Passed in so rendering stays pure and tests are stable. */
  now: number;
}

export function AdminFollowUpsContent({
  data,
  isLoading,
  loadError,
  onRetry,
  now,
}: AdminFollowUpsContentProps) {
  return (
    <AdminPage
      title="Follow-ups"
      description="Work the system could not finish on its own. The system keeps retrying; these are the cases that need a person."
    >
      {isLoading ? (
        <AdminLoading message="Loading follow-ups..." />
      ) : loadError || !data ? (
        <AdminErrorPanel message={loadError ?? "Could not load follow-ups."} onRetry={onRetry} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <AdminPanel
            description="Deletion waits until money and bookings are settled, so these often need a payout or refund decision first."
            flush
            title={`Blocked account deletions (${data.blockedDeletions.total})`}
          >
            {data.blockedDeletions.items.length === 0 ? (
              <div className="p-4 md:p-5">
                <AdminEmpty title="No deletions are blocked." />
              </div>
            ) : (
              <ul className="m-0 list-none divide-y divide-line p-0">
                {data.blockedDeletions.items.map((job) => {
                  const info = deletionBlockInfo(job.reason);
                  return (
                    <li className={rowClass} key={job.id}>
                      <p className="m-0 flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
                        {job.name ?? "Unknown account"}
                        {job.role ? <StatusBadge tone="neutral">{job.role === "OWNER" ? "Owner" : "Student"}</StatusBadge> : null}
                      </p>
                      <p className="m-0 text-label text-ink">{info.label}</p>
                      <p className="m-0 text-label text-muted">
                        Asked {daysAgo(job.requestedAt, now)} · {job.attempts} {job.attempts === 1 ? "attempt" : "attempts"}
                      </p>
                      {info.href ? (
                        <Link
                          className="inline-flex min-h-11 w-fit items-center text-label font-semibold text-brand-dark no-underline hover:underline"
                          href={info.href}
                        >
                          Open {info.href.replace("/admin/", "")}
                        </Link>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminPanel>

          <AdminPanel
            description="Booking emails that gave up after every retry. The in-app notification still exists; the person just never got the email."
            flush
            title={`Payment emails that never sent (${data.deadEmails.total})`}
          >
            {data.deadEmails.items.length === 0 ? (
              <div className="p-4 md:p-5">
                <AdminEmpty title="Every payment email was delivered." />
              </div>
            ) : (
              <ul className="m-0 list-none divide-y divide-line p-0">
                {data.deadEmails.items.map((email) => (
                  <li className={rowClass} key={email.id}>
                    <p className="m-0 text-body font-semibold text-ink">{deadEmailLabel(email.template)}</p>
                    <p className="m-0 text-label text-muted">
                      {email.hostelName ?? "A booking"} · gave up {daysAgo(email.failedAt, now)} after {email.attempts} tries
                      {email.errorCode ? ` · ${email.errorCode}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>

          <AdminPanel
            className="xl:col-span-2"
            description="Payments that arrived after a booking was cancelled or abandoned, from the last 30 days. Refund-required ones appear in Refunds."
            flush
            title="Recent late payments"
          >
            {data.latePayments.length === 0 ? (
              <div className="p-4 md:p-5">
                <AdminEmpty title="No late payments in the last 30 days." />
              </div>
            ) : (
              <ul className="m-0 list-none divide-y divide-line p-0">
                {data.latePayments.map((row) => (
                  <li className={`${rowClass} md:grid-cols-[minmax(0,1fr)_auto] md:items-center`} key={row.id}>
                    <div className="min-w-0">
                      <p className="m-0 text-body font-semibold text-ink">{row.hostelName ?? "A booking"}</p>
                      <p className="m-0 text-label text-muted">
                        {latePaymentLabel(row.reason, row.outcome)} · {dateFormatter.format(new Date(row.recordedAt))}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-body font-bold tabular-nums text-ink">
                        {currencyFormatter.format(row.amount)}
                      </span>
                      {row.outcome === "REFUND_REQUIRED" ? (
                        <Link
                          className="inline-flex min-h-11 items-center text-label font-semibold text-brand-dark no-underline hover:underline"
                          href="/admin/refunds"
                        >
                          Open refunds
                        </Link>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>
        </div>
      )}
    </AdminPage>
  );
}

export function AdminFollowUpsPage() {
  const [data, setData] = useState<AdminFollowUps | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    fetchAdminFollowUps(controller.signal)
      .then(setData)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load follow-ups."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount]);

  return (
    <AdminFollowUpsContent
      data={data}
      isLoading={isLoading}
      loadError={loadError}
      now={now}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  );
}

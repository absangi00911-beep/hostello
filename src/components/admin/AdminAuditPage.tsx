"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { secondaryButtonClassName } from "@/components/owner/ListingFormFields";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { describeRequestError } from "@/lib/request-errors";
import {
  AdminEmpty,
  AdminErrorPanel,
  AdminLoading,
  AdminPage,
  AdminPanel,
  AdminTabs,
} from "./AdminPage";
import {
  ADMIN_AUDIT_TABS,
  adminAuditActionLabel,
  fetchAdminAudit,
  type AdminAuditEntry,
  type AdminAuditFilter,
} from "./adminAudit";

const timeFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});

function actor(entry: AdminAuditEntry) {
  return entry.actorName ?? "A former admin";
}

function EntryCard({ entry }: { entry: AdminAuditEntry }) {
  return (
    <li className="grid gap-1 rounded-xl border border-line bg-surface p-4">
      <p className="m-0 text-body font-semibold text-ink">{adminAuditActionLabel(entry.action)}</p>
      <p className="m-0 text-label text-muted">
        {actor(entry)} · {timeFormatter.format(new Date(entry.createdAt))}
      </p>
      {entry.detail ? <p className="m-0 text-label text-ink">Reason: {entry.detail}</p> : null}
      {entry.targetId ? (
        <p className="m-0 break-all font-mono text-meta text-muted">
          {entry.targetType} {entry.targetId}
        </p>
      ) : null}
    </li>
  );
}

function AuditTable({ entries }: { entries: AdminAuditEntry[] }) {
  const head = "px-4 py-3 text-left text-meta font-semibold uppercase tracking-[0.06em] text-muted";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[48rem] border-collapse text-label">
        <caption className="sr-only">Admin actions</caption>
        <thead className="bg-surface-muted">
          <tr>
            <th className={head} scope="col">When</th>
            <th className={head} scope="col">Admin</th>
            <th className={head} scope="col">Action</th>
            <th className={head} scope="col">Target</th>
            <th className={head} scope="col">Reason</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {entries.map((entry) => (
            <tr key={entry.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3 text-muted">
                {timeFormatter.format(new Date(entry.createdAt))}
              </td>
              <td className="px-4 py-3 text-ink">{actor(entry)}</td>
              <td className="px-4 py-3 font-semibold text-ink">{adminAuditActionLabel(entry.action)}</td>
              <td className="break-all px-4 py-3 font-mono text-meta text-muted">
                {entry.targetId ? `${entry.targetType} ${entry.targetId}` : "—"}
              </td>
              <td className="px-4 py-3 text-ink">{entry.detail ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface AdminAuditContentProps {
  group: AdminAuditFilter;
  entries: AdminAuditEntry[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  onGroupChange: (group: AdminAuditFilter) => void;
  onRetry: () => void;
  onLoadMore: () => void;
}

export function AdminAuditContent({
  group,
  entries,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  onGroupChange,
  onRetry,
  onLoadMore,
}: AdminAuditContentProps) {
  return (
    <AdminPage
      title="Audit log"
      description="Who did what in the admin area, newest first. Payouts, refunds and payment-event retries keep their own detailed history on their pages."
    >
      <AdminTabs label="Filter actions" onChange={onGroupChange} options={ADMIN_AUDIT_TABS} value={group} />

      {isLoading ? (
        <AdminLoading message="Loading audit log..." />
      ) : loadError ? (
        <AdminErrorPanel message={loadError} onRetry={onRetry} />
      ) : entries.length === 0 ? (
        <AdminEmpty
          hint="Actions appear here as soon as an admin takes one."
          title="Nothing recorded yet."
        />
      ) : (
        <>
          <p aria-live="polite" className="m-0 text-label text-muted">
            {total} {total === 1 ? "action" : "actions"}
          </p>
          <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
            {entries.map((entry) => (
              <EntryCard entry={entry} key={entry.id} />
            ))}
          </ul>
          <AdminPanel className="hidden md:block" flush>
            <AuditTable entries={entries} />
          </AdminPanel>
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
          <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more</LoadingLabel>
        </button>
      ) : null}
    </AdminPage>
  );
}

export function AdminAuditPage() {
  const [group, setGroup] = useState<AdminAuditFilter>("ALL");
  const [entries, setEntries] = useState<AdminAuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    generation.current += 1;
    setIsLoading(true);
    setIsLoadingMore(false);
    setLoadError(null);
    setMoreError(null);
    fetchAdminAudit(group, 1, controller.signal)
      .then((result) => {
        setEntries(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load the audit log."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [group, retryCount]);

  const loadMore = useCallback(async () => {
    const started = generation.current;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchAdminAudit(group, page + 1);
      if (started !== generation.current) return;
      setEntries((current) => {
        const seen = new Set(current.map((entry) => entry.id));
        return [...current, ...result.data.filter((entry) => !seen.has(entry.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      if (started !== generation.current) return;
      setMoreError(describeRequestError(error, "Could not load more."));
    } finally {
      if (started === generation.current) setIsLoadingMore(false);
    }
  }, [group, page]);

  return (
    <AdminAuditContent
      entries={entries}
      group={group}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      onGroupChange={setGroup}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      total={total}
    />
  );
}

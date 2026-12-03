"use client";

import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Field,
  FormSection,
  controlProps,
  fieldClassName,
  secondaryButtonClassName,
} from "@/components/owner/ListingFormFields";
import { AdminUncertainActionNotice } from "./AdminUncertainActionNotice";
import { isUncertainAdminActionStatus } from "./adminActionState";
import { readAdminError } from "./adminListings";
import {
  VOID_REASON_MAX,
  auditActionLabel,
  canGenerateBatch,
  generateBlockedReason,
  parseAdminPayoutsPage,
  validateVoidReason,
  type AdminPayout,
  type AdminPayoutOwner,
} from "./adminPayouts";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";

const PAGE_SIZE = 25;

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
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});

const dangerButtonClassName = "btn-danger";

const STATUS_TONES: Record<AdminPayout["status"], StatusTone> = {
  PENDING: "warning",
  APPROVED: "info",
  PAID: "info",
  CANCELLED: "neutral",
};

const STATUS_LABELS: Record<AdminPayout["status"], string> = {
  PENDING: "Awaiting second approval",
  APPROVED: "Approved (settlement blocked)",
  PAID: "Paid",
  CANCELLED: "Voided",
};

export interface PayoutActionResult {
  /** Error to show on the card; null when the action succeeded. */
  error: string | null;
  uncertain?: boolean;
}

export type GenerateBatchAction = (
  owner: AdminPayoutOwner,
) => Promise<PayoutActionResult>;
export type ApproveAction = (
  owner: AdminPayoutOwner,
  payout: AdminPayout,
) => Promise<PayoutActionResult>;
export type VoidAction = (
  owner: AdminPayoutOwner,
  payout: AdminPayout,
  reason: string,
) => Promise<PayoutActionResult>;

function PayoutDestinationBlock({ payout }: { payout: AdminPayout }) {
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  if (payout.status !== "PENDING") return null;
  if (payout.destinationStatus === "available" && payout.destination) {
    const accountId = `payout-account-${payout.id}`;
    const accountNumber = payout.destination.bankAccountNumber;
    const maskedAccountNumber =
      accountNumber.length > 4
        ? `•••• ${accountNumber.slice(-4)}`
        : "••••";
    return (
      <dl className="m-0 grid gap-1 rounded-[12px] bg-surface-muted p-3 text-label">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-muted">Account title</dt>
          <dd className="m-0 font-semibold text-ink">
            {payout.destination.bankAccountTitle}
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-muted">Account number</dt>
          <dd
            className="m-0 font-semibold text-ink"
            id={accountId}
          >
            {showAccountNumber ? accountNumber : maskedAccountNumber}
          </dd>
        </div>
        <button
          aria-controls={accountId}
          aria-expanded={showAccountNumber}
          className="w-fit border-0 bg-transparent p-0 text-left font-semibold text-brand underline"
          onClick={() => setShowAccountNumber((shown) => !shown)}
          type="button"
        >
          {showAccountNumber ? "Hide account number" : "Show account number"}
        </button>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-muted">Bank</dt>
          <dd className="m-0 font-semibold text-ink">
            {payout.destination.bankName}
          </dd>
        </div>
      </dl>
    );
  }
  return (
    <p className="m-0 rounded-[12px] bg-surface-muted p-3 text-label text-danger">
      {payout.destinationStatus === "missing"
        ? "No bank details were saved with this batch. Void it and generate a new one after the owner completes their bank details."
        : "The saved bank details could not be decrypted. Void this batch and generate a new one."}
    </p>
  );
}

export function VoidForm({
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  busy: boolean;
  error: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [touched, setTouched] = useState(false);
  const fieldError = touched ? validateVoidReason(reason) : null;

  return (
    <div className="grid gap-3 rounded-[12px] bg-surface-muted p-4">
      <p className="m-0 text-label text-ink">
        Voiding releases the bookings in this batch so they return to the
        owner&apos;s ready-for-payout balance. Do this only if no transfer was
        sent.
      </p>
      <Field
        error={fieldError ?? undefined}
        id="payout-void-reason"
        label="Reason"
      >
        <textarea
          {...controlProps("payout-void-reason", fieldError ?? undefined)}
          className={fieldClassName}
          maxLength={VOID_REASON_MAX}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          value={reason}
        />
      </Field>
      <label className="flex items-start gap-2 text-label text-ink">
        <input
          checked={confirmed}
          className="mt-1"
          onChange={(event) => setConfirmed(event.target.checked)}
          type="checkbox"
        />
        <span>I confirm that no transfer was sent for this batch.</span>
      </label>
      {error ? (
        <p className="m-0 text-label text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          className={dangerButtonClassName}
          disabled={busy || !confirmed}
          onClick={() => {
            setTouched(true);
            if (!validateVoidReason(reason)) onConfirm(reason.trim());
          }}
          type="button"
        >
          <LoadingLabel loading={busy} loadingText="Working…">Void batch</LoadingLabel>
        </button>
        <button
          className={secondaryButtonClassName}
          disabled={busy}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function PayoutRow({
  owner,
  payout,
  onApprove,
  onVoid,
}: {
  owner: AdminPayoutOwner;
  payout: AdminPayout;
  onApprove: ApproveAction;
  onVoid: VoidAction;
}) {
  const [mode, setMode] = useState<"void" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);

  async function run(action: () => Promise<PayoutActionResult>) {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (result.error) {
      setError(result.error);
      setUncertain(result.uncertain === true);
    }
    else setMode(null);
  }

  return (
    <li className="grid gap-3 rounded-[12px] border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body font-semibold text-ink">
          {currencyFormatter.format(payout.amount)}
        </span>
        <StatusBadge tone={STATUS_TONES[payout.status]}>
          {STATUS_LABELS[payout.status]}
        </StatusBadge>
        <span className="text-label text-muted">
          Created {dateFormatter.format(new Date(payout.createdAt))}
        </span>
      </div>

      {payout.status === "PAID" ? (
        <p className="m-0 text-label text-muted">
          Paid
          {payout.paidAt
            ? ` ${dateFormatter.format(new Date(payout.paidAt))}`
            : ""}
          {payout.reference ? ` · reference ${payout.reference}` : ""}
        </p>
      ) : null}
      {payout.status === "APPROVED" ? (
        <p className="m-0 rounded-[12px] bg-surface-muted p-3 text-label text-ink" role="status">
          Approved by a second admin{payout.approvedAt ? ` on ${dateFormatter.format(new Date(payout.approvedAt))}` : ""}.
          Settlement is currently disabled: do not send funds or record a transfer until custody and independent settlement reconciliation are approved.
        </p>
      ) : null}
      {payout.status === "CANCELLED" ? (
        <p className="m-0 text-label text-muted">
          Voided
          {payout.cancelledAt
            ? ` ${dateFormatter.format(new Date(payout.cancelledAt))}`
            : ""}
          {payout.cancellationReason ? ` · ${payout.cancellationReason}` : ""}
        </p>
      ) : null}

      <PayoutDestinationBlock payout={payout} />

      {payout.auditEvents.length > 0 ? (
        <ul className="m-0 grid list-none gap-1 p-0 text-label text-muted">
          {payout.auditEvents.map((event) => (
            <li key={event.id}>
              {auditActionLabel(event.action)} ·{" "}
              {dateFormatter.format(new Date(event.createdAt))}
            </li>
          ))}
        </ul>
      ) : null}

      {uncertain ? <AdminUncertainActionNotice /> : null}
      {payout.status === "PENDING" && !uncertain ? (
        <>
          <p className="m-0 text-label text-muted">
            A different admin must review and approve this batch before any transfer. Approval does not move money, but it locks the booking claims and this workflow cannot void an approved batch. Settlement is disabled; do not approve operational batches until a safe recovery path and settlement controls are ready.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className={secondaryButtonClassName}
              disabled={busy}
              onClick={() => {
                setError(null);
                void run(() => onApprove(owner, payout));
              }}
              type="button"
            >
              <LoadingLabel loading={busy} loadingText="Approving...">Approve payout</LoadingLabel>
            </button>
            <button
              className={secondaryButtonClassName}
              disabled={busy}
              onClick={() => {
                setError(null);
                setMode(mode === "void" ? null : "void");
              }}
              type="button"
            >
              Void batch
            </button>
          </div>
          {mode === "void" ? (
            <VoidForm
              busy={busy}
              error={error}
              onCancel={() => setMode(null)}
              onConfirm={(reason) =>
                void run(() => onVoid(owner, payout, reason))
              }
            />
          ) : null}
        </>
      ) : null}
    </li>
  );
}

function OwnerCard({
  owner,
  payoutHistoryPerOwner,
  onGenerate,
  onApprove,
  onVoid,
}: {
  owner: AdminPayoutOwner;
  payoutHistoryPerOwner: number;
  onGenerate: GenerateBatchAction;
  onApprove: ApproveAction;
  onVoid: VoidAction;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const blocked = generateBlockedReason(owner);

  async function generate() {
    setBusy(true);
    setError(null);
    const result = await onGenerate(owner);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      setUncertain(result.uncertain === true);
    }
  }

  return (
    <li className="grid gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="grid gap-[2px]">
        <h3 className="m-0 text-body font-semibold text-ink">
          {owner.name}
        </h3>
        <p className="m-0 break-words text-label text-muted">{owner.email}</p>
      </div>
      <p className="m-0 text-label text-ink">
        Ready for payout:{" "}
        <strong>{currencyFormatter.format(owner.pendingBalance)}</strong>
      </p>
      {uncertain ? (
        <AdminUncertainActionNotice />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            className={secondaryButtonClassName}
            disabled={busy || !canGenerateBatch(owner)}
            onClick={() => void generate()}
            type="button"
          >
            <LoadingLabel loading={busy} loadingText="Working…">Generate payout batch</LoadingLabel>
          </button>
          {blocked ? (
            <span className="text-label text-muted">{blocked}</span>
          ) : null}
        </div>
      )}
      {error ? (
        <p className="m-0 text-label text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {owner.payouts.length > 0 ? (
        <div className="grid gap-2">
          <h4 className="m-0 text-label font-semibold text-ink">Payouts</h4>
          <ul className="m-0 grid list-none gap-3 p-0">
            {owner.payouts.map((payout) => (
              <PayoutRow
                key={payout.id}
                onApprove={onApprove}
                onVoid={onVoid}
                owner={owner}
                payout={payout}
              />
            ))}
          </ul>
          {owner.payoutHistoryTruncated ? (
            <p className="m-0 text-label text-muted">
              Showing the latest {payoutHistoryPerOwner} payouts.
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export interface AdminPayoutsContentProps {
  owners: AdminPayoutOwner[];
  total: number;
  payoutHistoryPerOwner: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  notice: { tone: "success" | "error"; text: string } | null;
  onRetry: () => void;
  onLoadMore: () => void;
  onGenerate: GenerateBatchAction;
  onApprove: ApproveAction;
  onVoid: VoidAction;
}

export function AdminPayoutsContent({
  owners,
  total,
  payoutHistoryPerOwner,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  notice,
  onRetry,
  onLoadMore,
  onGenerate,
  onApprove,
  onVoid,
}: AdminPayoutsContentProps) {
  return (
    <main id="main-content" className="w-full max-w-5xl pb-16 pt-8 md:pt-10">
      <Link
        className="inline-flex min-h-11 items-center text-label font-semibold text-brand hover:underline"
        href="/admin"
      >
        ← Back to admin console
      </Link>
      <h1 className="mb-0 mt-3 text-page-title font-semibold tracking-[-0.03em] text-ink">
        Owner payouts
      </h1>
      <p className="mb-6 mt-2 text-body text-muted">
        A second admin must approve each payout batch before any transfer. Transfers are manual and off-platform; settlement remains disabled until custody and independent reconciliation are approved. Do not send funds based on a batch or approval alone.
      </p>

      <div className="grid gap-5">
        {notice ? (
          <p
            className={`m-0 rounded-xl px-[13px] py-[11px] text-label ${notice.tone === "success" ? "bg-brand-soft text-brand-dark" : "bg-surface-muted text-danger"}`}
            role={notice.tone === "success" ? "status" : "alert"}
          >
            {notice.text}
          </p>
        ) : null}

        <FormSection title="Owners">
          {isLoading ? (
            <LoadingState className="text-muted" message="Loading payouts..." />
          ) : loadError ? (
            <div className="rounded-xl bg-surface-muted p-4" role="alert">
              <p className="m-0 text-danger">{loadError}</p>
              <button
                className={`${secondaryButtonClassName} mt-3`}
                onClick={onRetry}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : owners.length === 0 ? (
            <p className="m-0 text-body text-muted">
              No owners have money ready for payout or past payouts.
            </p>
          ) : (
            <>
              <p aria-live="polite" className="m-0 text-label text-muted">
                {total} {total === 1 ? "owner" : "owners"}
              </p>
              <ul className="m-0 grid list-none gap-3 p-0">
                {owners.map((owner) => (
                  <OwnerCard
                    key={owner.id}
                    onGenerate={onGenerate}
                    onApprove={onApprove}
                    onVoid={onVoid}
                    owner={owner}
                    payoutHistoryPerOwner={payoutHistoryPerOwner}
                  />
                ))}
              </ul>
            </>
          )}
          {moreError ? (
            <p
              className="m-0 rounded-xl bg-surface-muted px-[13px] py-[11px] text-label text-danger"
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
                aria-busy={isLoadingMore}
                onClick={onLoadMore}
                type="button"
              >
                <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more</LoadingLabel>
              </button>
            </div>
          ) : null}
        </FormSection>
      </div>
    </main>
  );
}

async function fetchPayouts(page: number, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  const response = await fetch(`/api/admin/payouts?${params.toString()}`, {
    signal,
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readAdminError(payload, "Could not load payouts."));
  }
  const parsed = parseAdminPayoutsPage(payload);
  if (!parsed) throw new Error("Could not load payouts.");
  return parsed;
}

export function AdminPayoutsPage() {
  const [owners, setOwners] = useState<AdminPayoutOwner[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [historyPerOwner, setHistoryPerOwner] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [notice, setNotice] = useState<
    { tone: "success" | "error"; text: string } | null
  >(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setMoreError(null);
    fetchPayouts(1, controller.signal)
      .then((result) => {
        setOwners(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
        setHistoryPerOwner(result.payoutHistoryPerOwner);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load payouts."),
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
      const result = await fetchPayouts(page + 1);
      setOwners((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.data.filter((item) => !seen.has(item.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      setMoreError(
        describeRequestError(error, "Could not load more owners."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [page]);

  /** Shared write helper: refreshes the list after success or a 409/404. */
  const send = useCallback(
    async (
      url: string,
      method: "POST" | "PATCH",
      body: unknown,
      successText: string,
      fallback: string,
    ): Promise<PayoutActionResult> => {
      try {
        const response = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (response.ok) {
          setNotice({ tone: "success", text: successText });
          setRetryCount((count) => count + 1);
          return { error: null };
        }
        const payload: unknown = await response.json().catch(() => null);
        const message = readAdminError(payload, fallback);
        if (response.status === 404 || response.status === 409) {
          // Someone else changed it, or the state moved on; show fresh data.
          setNotice({ tone: "error", text: message });
          setRetryCount((count) => count + 1);
        }
        return {
          error: message,
          uncertain: isUncertainAdminActionStatus(response.status),
        };
      } catch {
        return { error: fallback, uncertain: true };
      }
    },
    [],
  );

  const generate = useCallback<GenerateBatchAction>(
    (owner) =>
      send(
        "/api/admin/payouts",
        "POST",
        { ownerId: owner.id },
        `Payout batch created for ${owner.name}.`,
        "We couldn't create the batch. Please try again.",
      ),
    [send],
  );

  const approve = useCallback<ApproveAction>(
    (owner, payout) =>
      send(
        `/api/admin/payouts/${encodeURIComponent(payout.id)}`,
        "PATCH",
        { action: "approve" },
        `Payout batch for ${owner.name} approved by a second admin. No transfer was sent.`,
        "We couldn't approve this payout. Please try again.",
      ),
    [send],
  );

  const voidBatch = useCallback<VoidAction>(
    (owner, payout, reason) =>
      send(
        `/api/admin/payouts/${encodeURIComponent(payout.id)}`,
        "PATCH",
        { action: "void", reason, confirmTransferNotSent: true },
        `Payout batch for ${owner.name} voided.`,
        "We couldn't void this batch. Please try again.",
      ),
    [send],
  );

  return (
    <AdminPayoutsContent
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      notice={notice}
      onGenerate={generate}
      onLoadMore={() => void loadMore()}
      onApprove={approve}
      onRetry={() => setRetryCount((count) => count + 1)}
      onVoid={voidBatch}
      owners={owners}
      payoutHistoryPerOwner={historyPerOwner}
      total={total}
    />
  );
}

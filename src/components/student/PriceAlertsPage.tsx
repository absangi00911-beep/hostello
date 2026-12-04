"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Money } from "@/components/icons/HostelloIcons";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import {
  Card,
  CardHeader,
  EmptyPanel,
  Field,
  Notice,
  SectionError,
  cardBodyClassName,
  formatPkr,
  inputClassName,
} from "./kit";
import {
  isAtOrBelowTarget,
  parseFavoritesPage,
  parsePriceAlert,
  parsePriceAlerts,
  readApiError,
  type PriceAlert,
} from "./student-data";

type SavedHostel = { id: string; name: string; city: string; pricePerMonth: number };

const smallButton = `${buttonClassName("secondary")} min-h-11 px-4`;

/** Whole rupees only; the API rejects fractions. Returns null for anything unusable. */
export function parseTargetPrice(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) && value > 0 && value <= 2_147_483_647 ? value : null;
}

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload: unknown = await response.json().catch(() => null);
  return { ok: response.ok, payload };
}

/* ------------------------------------------------------------------- cards */

function AlertRow({
  alert,
  busy,
  onChange,
  onRemove,
}: {
  alert: PriceAlert;
  busy: boolean;
  onChange: (alert: PriceAlert, changes: { targetPrice?: number; active?: boolean }) => Promise<boolean>;
  onRemove: (alert: PriceAlert) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(alert.targetPrice));
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveTarget(event: FormEvent) {
    event.preventDefault();
    const next = parseTargetPrice(draft);
    if (next === null) return setError("Enter a whole amount in rupees, like 15000.");
    setError(null);
    if (await onChange(alert, { targetPrice: next })) setEditing(false);
  }

  const reached = alert.active && isAtOrBelowTarget(alert);

  return (
    <li className="grid gap-3 border-0 border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <Link
            className="text-body font-semibold text-ink no-underline hover:underline"
            href={`/hostels/${alert.hostel.slug}`}
          >
            {alert.hostel.name}
          </Link>
          <p className="m-0 text-label text-muted">
            {alert.hostel.city} · now {formatPkr(alert.hostel.pricePerMonth)}/month
          </p>
        </div>
        <StatusBadge tone={alert.active ? "info" : "neutral"}>
          {alert.active ? "Watching" : "Paused"}
        </StatusBadge>
      </div>

      {editing ? (
        <form className="grid max-w-sm gap-3" onSubmit={(event) => void saveTarget(event)}>
          <Field
            error={error}
            htmlFor={`target-${alert.id}`}
            label="Email me when the rent is below (PKR per month)"
          >
            <input
              className={inputClassName}
              id={`target-${alert.id}`}
              inputMode="numeric"
              onChange={(event) => setDraft(event.target.value)}
              value={draft}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button className={`${buttonClassName("primary")} min-h-11 px-5`} disabled={busy} type="submit">
              <LoadingLabel loading={busy} loadingText="Saving…">
                Save
              </LoadingLabel>
            </button>
            <button
              className={smallButton}
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setError(null);
                setDraft(String(alert.targetPrice));
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <p className="m-0 text-body text-ink">
          Email me when it drops below <strong>{formatPkr(alert.targetPrice)}</strong>
        </p>
      )}

      {reached && !editing ? (
        <Notice>
          This hostel is already at or below your target. Lower it to be told about the next drop.
        </Notice>
      ) : null}

      {editing ? null : (
        <div className="flex flex-wrap gap-2">
          <button className={smallButton} disabled={busy} onClick={() => setEditing(true)} type="button">
            Change price
          </button>
          <button
            className={smallButton}
            disabled={busy}
            onClick={() => void onChange(alert, { active: !alert.active })}
            type="button"
          >
            {alert.active ? "Pause" : "Resume"}
          </button>
          {confirmRemove ? (
            <>
              <button
                className={`${buttonClassName("danger")} min-h-11 px-4`}
                disabled={busy}
                onClick={() => onRemove(alert)}
                type="button"
              >
                Remove alert
              </button>
              <button className={smallButton} onClick={() => setConfirmRemove(false)} type="button">
                Keep it
              </button>
            </>
          ) : (
            <button
              className="min-h-11 rounded-lg border-0 bg-transparent px-2 text-label font-semibold text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              disabled={busy}
              onClick={() => setConfirmRemove(true)}
              type="button"
            >
              Remove
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function CreateForm({
  busy,
  candidates,
  onCreate,
}: {
  busy: boolean;
  candidates: SavedHostel[];
  onCreate: (hostelId: string, targetPrice: number) => Promise<string | null>;
}) {
  const [hostelId, setHostelId] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selected = candidates.find((hostel) => hostel.id === hostelId);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const target = parseTargetPrice(price);
    if (!selected) return setError("Choose one of your saved hostels.");
    if (target === null) return setError("Enter a whole amount in rupees, like 15000.");
    setError(null);
    const failure = await onCreate(selected.id, target);
    if (failure) return setError(failure);
    setHostelId("");
    setPrice("");
  }

  return (
    <form className="grid max-w-md gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <Field error={null} htmlFor="price-alert-hostel" label="Saved hostel">
        <select
          className={inputClassName}
          id="price-alert-hostel"
          onChange={(event) => {
            setHostelId(event.target.value);
            setError(null);
          }}
          value={hostelId}
        >
          <option value="">Choose a hostel…</option>
          {candidates.map((hostel) => (
            <option key={hostel.id} value={hostel.id}>
              {hostel.name} · {hostel.city}
            </option>
          ))}
        </select>
      </Field>
      <Field
        error={error}
        hint={selected ? `Currently ${formatPkr(selected.pricePerMonth)} per month.` : undefined}
        htmlFor="price-alert-target"
        label="Email me when the rent is below (PKR per month)"
      >
        <input
          className={inputClassName}
          id="price-alert-target"
          inputMode="numeric"
          onChange={(event) => setPrice(event.target.value)}
          placeholder="15000"
          value={price}
        />
      </Field>
      <div>
        <button
          className={`${buttonClassName("primary")} min-h-11 px-5`}
          disabled={busy || !hostelId || !price}
          type="submit"
        >
          <LoadingLabel loading={busy} loadingText="Adding…">
            Add price alert
          </LoadingLabel>
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------- page */

export function PriceAlertsPageContent({
  alerts,
  busyId,
  candidates,
  error,
  isLoading,
  notice,
  onChange,
  onCreate,
  onRemove,
  onRetry,
}: {
  alerts: PriceAlert[];
  busyId: string | null;
  candidates: SavedHostel[];
  error: string | null;
  isLoading: boolean;
  notice: string | null;
  onChange: (alert: PriceAlert, changes: { targetPrice?: number; active?: boolean }) => Promise<boolean>;
  onCreate: (hostelId: string, targetPrice: number) => Promise<string | null>;
  onRemove: (alert: PriceAlert) => void;
  onRetry: () => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5">
      {notice ? <Notice>{notice}</Notice> : null}

      <Card aria-labelledby="your-price-alerts">
        <CardHeader id="your-price-alerts" title="Your price alerts" />
        {isLoading ? (
          <p className={`${cardBodyClassName} m-0 text-label text-muted`} role="status">
            Loading your price alerts…
          </p>
        ) : error ? (
          <div className={cardBodyClassName}>
            <SectionError message={error} onRetry={onRetry} />
          </div>
        ) : alerts.length === 0 ? (
          <div className={cardBodyClassName}>
            <EmptyPanel
              body="Pick a saved hostel below and set the monthly rent you would like to pay. We email you once it drops under that."
              icon={Money}
              title="No price alerts yet"
            />
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {alerts.map((alert) => (
              <AlertRow
                alert={alert}
                busy={busyId === alert.id}
                key={alert.id}
                onChange={onChange}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </Card>

      {isLoading || error ? null : (
        <Card aria-labelledby="add-price-alert">
          <CardHeader id="add-price-alert" title="Add a price alert" />
          <div className={cardBodyClassName}>
            {candidates.length === 0 ? (
              <p className="m-0 text-label text-muted">
                {alerts.length > 0
                  ? "Every hostel you have saved already has an alert. "
                  : "Price alerts work on hostels you have saved. "}
                <Link className="font-semibold text-brand-dark" href="/wishlists">
                  Go to Wishlists
                </Link>
              </p>
            ) : (
              <CreateForm busy={busyId === "new"} candidates={candidates} onCreate={onCreate} />
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

export function PriceAlertsPage() {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [saved, setSaved] = useState<SavedHostel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fail = "We couldn’t load your price alerts.";

    Promise.all([
      fetch("/api/price-alerts?page=1&limit=50", { signal: controller.signal }),
      fetch("/api/favorites?page=1&limit=50", { signal: controller.signal }),
    ])
      .then(async ([alertsResponse, favoritesResponse]) => {
        const alertsPayload: unknown = await alertsResponse.json().catch(() => null);
        if (!alertsResponse.ok) throw new Error(readApiError(alertsPayload) ?? fail);
        const parsedAlerts = parsePriceAlerts(alertsPayload);
        if (!parsedAlerts) throw new Error(fail);

        // Saved hostels only power the "add" form; if they fail, existing alerts still show.
        const favoritesPayload: unknown = await favoritesResponse.json().catch(() => null);
        const favorites = favoritesResponse.ok ? parseFavoritesPage(favoritesPayload) : null;

        if (controller.signal.aborted) return;
        setAlerts(parsedAlerts);
        setSaved(
          (favorites?.data ?? []).map(({ id, name, city, pricePerMonth }) => ({
            id,
            name,
            city,
            pricePerMonth,
          })),
        );
        setError(null);
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(describeRequestError(cause, fail));
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setAttempt((count) => count + 1);
  }, []);

  const candidates = saved.filter((hostel) => !alerts.some((alert) => alert.hostel.id === hostel.id));

  async function handleChange(alert: PriceAlert, changes: { targetPrice?: number; active?: boolean }) {
    setBusyId(alert.id);
    setNotice(null);
    try {
      const result = await send(`/api/price-alerts/${encodeURIComponent(alert.id)}`, "PATCH", changes);
      const updated = result.ok && result.payload && typeof result.payload === "object"
        ? parsePriceAlert((result.payload as { data?: unknown }).data)
        : null;
      if (!updated) {
        setNotice(readApiError(result.payload) ?? "Could not update that alert.");
        return false;
      }
      setAlerts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        changes.active === undefined
          ? "Price alert updated."
          : changes.active
            ? "Alert resumed."
            : "Alert paused. We won’t email you until you resume it.",
      );
      return true;
    } catch (cause) {
      setNotice(describeRequestError(cause, "Could not update that alert."));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(alert: PriceAlert) {
    setBusyId(alert.id);
    setNotice(null);
    try {
      const result = await send(`/api/price-alerts/${encodeURIComponent(alert.id)}`, "DELETE");
      if (!result.ok) {
        setNotice(readApiError(result.payload) ?? "Could not remove that alert.");
        return;
      }
      setAlerts((current) => current.filter((item) => item.id !== alert.id));
      setNotice("Price alert removed.");
    } catch (cause) {
      setNotice(describeRequestError(cause, "Could not remove that alert."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreate(hostelId: string, targetPrice: number): Promise<string | null> {
    setBusyId("new");
    setNotice(null);
    try {
      const result = await send("/api/price-alerts", "POST", { hostelId, targetPrice });
      if (!result.ok) return readApiError(result.payload) ?? "Could not add that alert.";
      // The create endpoint omits the hostel details, so reload the list.
      setNotice("Price alert added.");
      retry();
      return null;
    } catch (cause) {
      return describeRequestError(cause, "Could not add that alert.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PriceAlertsPageContent
      alerts={alerts}
      busyId={busyId}
      candidates={candidates}
      error={error}
      isLoading={isLoading}
      notice={notice}
      onChange={handleChange}
      onCreate={handleCreate}
      onRemove={(alert) => void handleRemove(alert)}
      onRetry={retry}
    />
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  parseBookingsPage,
  summarizePendingRequests,
  type PendingRequestsSummary,
} from "./ownerBookings";

const PAGE_SIZE = 20;

type CalloutState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; summary: PendingRequestsSummary };

/** What the owner sees; kept separate from fetching so it can be tested on its own. */
export function PendingRequestsCalloutView({ state }: { state: CalloutState }) {
  if (state.kind === "loading") return null;

  if (state.kind === "error") {
    // Never stay silent when we could not check: silence would read as "nothing is waiting".
    return (
      <p
        className="mb-6 mt-0 rounded-lg border border-line bg-surface px-4 py-3 text-label text-muted"
        role="status"
      >
        We couldn&apos;t check for booking requests.{" "}
        <Link className="font-semibold text-brand-dark hover:underline" href="/owner/bookings">
          View booking requests
        </Link>
      </p>
    );
  }

  const { count, soonest } = state.summary;
  if (count === 0) return null;

  const detail =
    soonest?.kind === "open"
      ? soonest.label
      : soonest?.kind === "expired"
        ? "At least one response window has ended."
        : null;
  const urgent = soonest?.kind === "expired" || (soonest?.kind === "open" && soonest.urgent);

  return (
    <section
      aria-labelledby="pending-requests-heading"
      className={`relative mb-6 flex flex-col gap-4 overflow-hidden rounded-xl border bg-warn-soft py-4 pl-5 pr-4 sm:flex-row sm:items-center sm:justify-between sm:pr-5 ${
        urgent ? "border-danger" : "border-line"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1.5 ${urgent ? "bg-danger" : "bg-warm"}`}
      />
      <div className="min-w-0">
        <h2
          className="m-0 text-title font-semibold text-ink"
          id="pending-requests-heading"
        >
          {count} booking {count === 1 ? "request needs" : "requests need"} your response
        </h2>
        {detail ? (
          <p className={`mb-0 mt-1 text-label ${urgent ? "font-semibold text-danger" : "text-warn-ink"}`}>
            {detail}
          </p>
        ) : null}
      </div>
      <Link
        className="inline-flex min-h-11 flex-none items-center justify-center rounded-lg bg-brand px-5 text-label font-semibold text-white no-underline hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        href="/owner/bookings"
      >
        Review requests
      </Link>
    </section>
  );
}

export function PendingRequestsCallout() {
  const [state, setState] = useState<CalloutState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `/api/bookings?page=1&limit=${PAGE_SIZE}&status=PENDING`,
          { signal: controller.signal },
        );
        const payload: unknown = await response.json().catch(() => null);
        const parsed = response.ok ? parseBookingsPage(payload) : null;
        if (controller.signal.aborted) return;
        setState(
          parsed
            ? { kind: "ready", summary: summarizePendingRequests(parsed, Date.now()) }
            : { kind: "error" },
        );
      } catch {
        if (!controller.signal.aborted) setState({ kind: "error" });
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return <PendingRequestsCalloutView state={state} />;
}

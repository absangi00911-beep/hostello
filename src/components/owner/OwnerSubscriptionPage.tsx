"use client";

import { PageHeader } from "./ownerUi";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCallback, useEffect, useState } from "react";
import { PLANS } from "@/config/plans";
import {
  FormSection,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "./ListingFormFields";
import {
  SUBSCRIPTION_STATUS_LABELS,
  parseCheckoutUrl,
  parseSubscription,
  readSubscriptionError,
  type OwnerSubscription,
  type SubscriptionReturnState,
} from "./ownerSubscription";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingState } from "@/components/ui/LoadingState";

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

function PlanCard({
  current,
  perks,
  planKey,
}: {
  current: boolean;
  perks: readonly string[];
  planKey: "FREE" | "PRO";
}) {
  const plan = PLANS[planKey];
  return (
    <div
      className={`grid content-start gap-4 rounded-xl border bg-surface p-5 sm:p-6 ${
        current ? "border-brand ring-1 ring-brand" : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-title font-semibold text-ink">{plan.label}</h3>
        {current ? <StatusBadge tone="info">Current plan</StatusBadge> : null}
      </div>
      <p className="m-0 text-[2rem] font-bold leading-none tabular-nums tracking-[-0.03em] text-ink">
        {plan.price === 0 ? "Free" : currencyFormatter.format(plan.price)}
        {plan.price > 0 ? (
          <span className="text-label font-medium tracking-normal text-muted"> / month</span>
        ) : null}
      </p>
      <ul className="m-0 grid list-none gap-2.5 border-t border-line p-0 pt-4 text-label text-ink">
        {perks.map((perk) => (
          <li className="flex items-start gap-2.5" key={perk}>
            <svg
              aria-hidden="true"
              className="mt-0.5 flex-none text-brand"
              fill="none"
              height="16"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              viewBox="0 0 16 16"
              width="16"
            >
              <path d="m3 8.5 3.2 3L13 4.5" />
            </svg>
            <span>{perk}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface OwnerSubscriptionContentProps {
  isLoading: boolean;
  loadError: string | null;
  data: OwnerSubscription | null;
  returnState: SubscriptionReturnState;
  isUpgrading: boolean;
  upgradeError: string | null;
  onRetry: () => void;
  onUpgrade: () => void;
}

export function OwnerSubscriptionContent({
  isLoading,
  loadError,
  data,
  returnState,
  isUpgrading,
  upgradeError,
  onRetry,
  onUpgrade,
}: OwnerSubscriptionContentProps) {
  const isPro = data?.plan === "PRO";
  const limit = PLANS.FREE.maxListings;

  return (
    <main id="main-content" className="w-full">
      <PageHeader
        description={"Choose the plan that fits how many listings you run."}
        title="Subscription"
      />

      {isLoading ? (
        <LoadingState className="text-muted" message="Loading subscription..." />
      ) : loadError || !data ? (
        <div className="rounded-xl bg-surface-muted p-4" role="alert">
          <p className="m-0 text-danger">
            {loadError ?? "Could not load your subscription."}
          </p>
          <button
            className={`${secondaryButtonClassName} mt-3`}
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-5">
          {returnState === "upgraded" && !isPro ? (
            <p
              className="m-0 rounded-xl border border-line bg-warn-soft px-4 py-3 text-label text-warn-ink"
              role="status"
            >
              Thanks. We&apos;re waiting for the payment confirmation. Pro
              switches on as soon as it arrives, usually within a minute.{" "}
              <button
                className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-warn-ink underline"
                onClick={onRetry}
                type="button"
              >
                Check again
              </button>
            </p>
          ) : null}
          {returnState === "upgraded" && isPro ? (
            <p
              className="m-0 rounded-xl border border-brand bg-brand-soft px-4 py-3 text-label text-brand-dark"
              role="status"
            >
              Payment received. Your Pro plan is active.
            </p>
          ) : null}
          {returnState === "cancelled" && !isPro ? (
            <p
              className="m-0 rounded-xl border border-line bg-surface px-4 py-3 text-label text-muted"
              role="status"
            >
              Checkout was cancelled and you weren&apos;t charged. You can
              upgrade whenever you&apos;re ready.
            </p>
          ) : null}

          <FormSection title="Your plan">
            <p className="m-0 text-body text-ink">
              You&apos;re on the{" "}
              <strong>{isPro ? PLANS.PRO.label : PLANS.FREE.label}</strong>{" "}
              plan.
              {data.subscription && isPro
                ? ` Status: ${SUBSCRIPTION_STATUS_LABELS[data.subscription.status]}.`
                : ""}
            </p>
            {isPro && data.subscription?.endDate ? (
              <p className="m-0 text-label text-muted">
                Current period ends{" "}
                {dateFormatter.format(new Date(data.subscription.endDate))}.
              </p>
            ) : null}
            <p className="m-0 text-label text-muted">
              {isPro
                ? `${data.listingCount} ${data.listingCount === 1 ? "listing" : "listings"} (no limit on Pro).`
                : `${data.listingCount} of ${limit} included ${limit === 1 ? "listing" : "listings"} used.`}
            </p>
            {!isPro && data.listingCount > limit ? (
              <p className="m-0 text-label text-warn-ink" role="status">
                {data.listingCount} listings used. This Free plan allows 1
                listing. New listings cannot be submitted until you remove one
                or upgrade to Pro.
              </p>
            ) : null}
          </FormSection>

          <div className="grid gap-4 md:grid-cols-2">
            <PlanCard current={!isPro} perks={PLANS.FREE.perks} planKey="FREE" />
            <PlanCard current={isPro} perks={PLANS.PRO.perks} planKey="PRO" />
          </div>

          {!isPro ? (
            <div className="grid gap-3">
              {upgradeError ? (
                <p
                  className="m-0 rounded-xl border border-danger bg-surface px-4 py-3 text-label text-danger"
                  role="alert"
                >
                  {upgradeError}
                </p>
              ) : null}
              <button
                className={`${primaryButtonClassName} w-full md:ml-auto md:w-auto`}
                disabled={isUpgrading}
                onClick={onUpgrade}
                type="button"
              >
                {isUpgrading
                  ? "Redirecting to checkout…"
                  : `Upgrade to Pro for ${currencyFormatter.format(PLANS.PRO.price)}`}
              </button>
              <p className="m-0 text-label text-muted md:text-right">
                You&apos;ll pay securely with Safepay and come back here
                afterwards.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </main>
  );
}

export function OwnerSubscriptionPage({
  returnState,
}: {
  returnState: SubscriptionReturnState;
}) {
  const [data, setData] = useState<OwnerSubscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    fetch("/api/owner/subscription", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            readSubscriptionError(payload, "Could not load your subscription."),
          );
        }
        const parsed = parseSubscription(payload);
        if (!parsed) throw new Error("Could not load your subscription.");
        setData(parsed);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load your subscription."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount]);

  const upgrade = useCallback(async () => {
    setIsUpgrading(true);
    setUpgradeError(null);
    try {
      const response = await fetch("/api/owner/subscription", {
        method: "POST",
      });
      const payload: unknown = await response.json().catch(() => null);
      const checkoutUrl = response.ok ? parseCheckoutUrl(payload) : null;
      if (!checkoutUrl) {
        setUpgradeError(
          readSubscriptionError(
            payload,
            "We couldn't start checkout. Please try again.",
          ),
        );
        setIsUpgrading(false);
        return;
      }
      window.location.assign(checkoutUrl);
    } catch {
      setUpgradeError("We couldn't start checkout. Please try again.");
      setIsUpgrading(false);
    }
  }, []);

  return (
    <OwnerSubscriptionContent
      data={data}
      isLoading={isLoading}
      isUpgrading={isUpgrading}
      loadError={loadError}
      onRetry={() => setRetryCount((count) => count + 1)}
      onUpgrade={() => void upgrade()}
      returnState={returnState}
      upgradeError={upgradeError}
    />
  );
}

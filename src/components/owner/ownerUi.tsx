import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Small building blocks shared by every owner screen so spacing, type and states are identical
 * from page to page. Surfaces are flat with a 1px border (DESIGN.md); blue is only for actions.
 */

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const ownerCurrency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const ownerNumber = new Intl.NumberFormat("en-PK");

export function PageHeader({
  actions,
  actionsClassName = "flex",
  description,
  title,
}: {
  actions?: ReactNode;
  actionsClassName?: string;
  description?: ReactNode;
  title: string;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="m-0 text-[1.625rem] font-bold leading-tight tracking-[-0.025em] text-ink md:text-[2rem]">
          {title}
        </h1>
        {description ? (
          <p className="mb-0 mt-1.5 max-w-prose text-body text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className={`${actionsClassName} flex-wrap items-center gap-2`}>{actions}</div> : null}
    </header>
  );
}

/** A bordered panel. Pass `title` for a titled section; padding is the same everywhere. */
export function Panel({
  actions,
  children,
  className = "",
  description,
  id,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  id?: string;
  title?: string;
}) {
  const headingId = id && title ? `${id}-heading` : undefined;
  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-xl border border-line bg-surface ${className}`}
      id={id}
    >
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="m-0 text-title font-semibold text-ink" id={headingId}>
              {title}
            </h2>
            {description ? (
              <p className="mb-0 mt-1 text-label text-muted">{description}</p>
            ) : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

/** One number with a label. No icon tile: the figure is the point. */
export function Stat({
  emphasis = false,
  hint,
  label,
  value,
}: {
  emphasis?: boolean;
  hint?: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 px-4 py-4 sm:px-5">
      <dt className="text-label font-medium text-muted">{label}</dt>
      <dd
        className={`m-0 mt-1 font-bold tabular-nums tracking-[-0.02em] text-ink [overflow-wrap:anywhere] ${
          emphasis
            ? "text-[1.75rem] sm:text-[clamp(1.25rem,2.4vw,1.875rem)]"
            : "text-[1.375rem] sm:text-[clamp(1.25rem,2.2vw,1.625rem)]"
        }`}
      >
        {value}
      </dd>
      {hint ? <p className="mb-0 mt-1 text-meta text-muted">{hint}</p> : null}
    </div>
  );
}

/** Stats share one bordered strip and split with hairlines instead of becoming four separate cards. */
export function StatStrip({
  children,
  columns = 4,
  label,
}: {
  children: ReactNode;
  columns?: 3 | 4 | "hero";
  label: string;
}) {
  return (
    <dl
      aria-label={label}
      className={`m-0 grid overflow-hidden rounded-xl border border-line bg-surface [&>div]:border-line ${
        columns === 3
          ? "grid-cols-3 [&>div:nth-child(n+2)]:border-l"
          : columns === "hero"
            ? "grid-cols-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr] [&>div:first-child]:col-span-3 sm:[&>div:first-child]:col-span-1 [&>div:nth-child(n+2)]:border-t sm:[&>div:nth-child(n+2)]:border-t-0 [&>div:nth-child(n+3)]:border-l sm:[&>div:nth-child(2)]:border-l"
            : "grid-cols-2 [&>div:nth-child(n+3)]:border-t [&>div:nth-child(even)]:border-l lg:grid-cols-4 lg:[&>div:nth-child(n+3)]:border-t-0 lg:[&>div:nth-child(n+2)]:border-l"
      }`}
    >
      {children}
    </dl>
  );
}

/** Filter control: a single scrollable row of toggle buttons that never wraps awkwardly on phones. */
export function FilterTabs<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div
        aria-label={label}
        className="inline-flex min-w-full gap-1 rounded-xl border border-line bg-surface p-1 sm:min-w-0"
        role="group"
      >
        {options.map((option) => (
          <button
            aria-pressed={value === option.value}
            className={`min-h-11 flex-none cursor-pointer whitespace-nowrap rounded-lg border-0 bg-transparent px-4 text-label font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-ink aria-pressed:bg-brand-soft aria-pressed:text-brand-dark ${focusRing}`}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  action,
  children,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  title?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      {title ? <p className="m-0 text-title font-semibold text-ink">{title}</p> : null}
      <p className={`mx-auto mb-0 max-w-md text-body text-muted ${title ? "mt-1.5" : "mt-0"}`}>
        {children}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function InlineLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center text-label font-semibold text-brand-dark no-underline hover:underline ${focusRing}`}
      href={href}
    >
      {children}
    </Link>
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none ${className}`}
    />
  );
}

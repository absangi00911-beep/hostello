import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { LoadingState } from "@/components/ui/LoadingState";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Page frame for every admin screen: one title row (title, short purpose, page
 * actions) and a single content column. Width is capped so dense tables stay
 * readable on very wide monitors; the shell supplies the gutters.
 */
export function AdminPage({
  title,
  description,
  actions,
  back,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <main id="main-content" className="mx-auto grid w-full max-w-[1400px] gap-5 md:gap-6">
      <header className="grid gap-3">
        {back ? (
          <Link
            href={back.href}
            className={`inline-flex min-h-11 w-fit items-center gap-1 rounded-md pr-2 text-label font-semibold text-muted no-underline hover:text-ink ${focusRing}`}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 max-w-2xl">
            <h1 className="m-0 text-page-title font-bold tracking-[-0.03em] text-ink">{title}</h1>
            {description ? (
              <p className="mb-0 mt-1.5 text-body text-muted">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </header>
      {children}
    </main>
  );
}

export interface AdminTabOption<T extends string> {
  value: T;
  label: string;
  /** Optional queue size shown beside the label. */
  count?: number;
}

/**
 * Status filter. On phones it scrolls sideways inside its own track, with
 * snap points, so the page never scrolls sideways; from `md` it wraps.
 */
export function AdminTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<AdminTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      aria-label={label}
      role="group"
      className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex min-h-11 flex-none snap-start items-center gap-2 rounded-full border px-4 text-label font-semibold transition-colors ${focusRing} ${
              selected
                ? "border-ink bg-ink text-white"
                : "border-line-strong bg-surface text-ink hover:bg-surface-muted"
            }`}
          >
            {option.label}
            {typeof option.count === "number" ? (
              <span
                className={`rounded-full px-1.5 text-meta tabular-nums ${
                  selected ? "bg-white/20 text-white" : "bg-surface-muted text-muted"
                }`}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** White surface with a fine border. Flat on purpose: depth is reserved for actions. */
export function AdminPanel({
  title,
  description,
  action,
  children,
  className = "",
  flush = false,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Remove body padding so a table or list can run edge to edge. */
  flush?: boolean;
}) {
  return (
    <section className={`overflow-hidden rounded-xl border border-line bg-surface ${className}`}>
      {title || action ? (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2 md:px-5">
          {title ? (
            <div className="min-w-0 py-1">
              <h2 className="m-0 text-body font-bold text-ink">{title}</h2>
              {description ? <p className="m-0 text-label text-muted">{description}</p> : null}
            </div>
          ) : (
            <span />
          )}
          {action}
        </div>
      ) : null}
      <div className={flush ? "" : "grid gap-4 p-4 md:p-5"}>{children}</div>
    </section>
  );
}

export function AdminEmpty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="grid justify-items-center gap-1 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <p className="m-0 text-body font-semibold text-ink">{title}</p>
      {hint ? <p className="m-0 max-w-sm text-label text-muted">{hint}</p> : null}
    </div>
  );
}

export function AdminErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-warn-soft px-4 py-3"
    >
      <p className="m-0 text-label font-semibold text-danger">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center rounded-lg border border-danger/40 bg-surface px-4 text-label font-semibold text-danger hover:bg-warn-soft"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function AdminLoading({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-10">
      <LoadingState className="justify-center text-muted" message={message} />
    </div>
  );
}

/** Label/value pair used inside mobile cards and detail panels. */
export function AdminFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-meta font-semibold uppercase tracking-[0.06em] text-muted">{label}</dt>
      <dd className="m-0 mt-0.5 break-words text-label text-ink">{children}</dd>
    </div>
  );
}

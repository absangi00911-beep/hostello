"use client";

import type { ReactNode } from "react";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const inputClassName =
  "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  /** Shown beside the label when it is a number; hidden while unknown. */
  count?: number;
}

/**
 * A row of filter chips. Each chip is a toggle button that reports its state
 * with `aria-pressed`; the group is labelled for assistive technology. On
 * phones the row scrolls sideways instead of wrapping into several lines.
 */
export function FilterChips<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: readonly ChipOption<T>[];
  value: T;
}) {
  return (
    <div
      aria-label={label}
      className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
      role="group"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            aria-pressed={selected}
            className={`inline-flex min-h-11 flex-none snap-start items-center gap-2 rounded-lg border px-3.5 text-label font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none ${focusRing} ${
              selected
                ? "border-brand bg-brand-soft text-brand-dark"
                : "border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink"
            }`}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {option.label}
            {typeof option.count === "number" ? (
              <span
                className={`rounded-md px-1.5 text-meta tabular-nums ${
                  selected ? "bg-surface text-brand-dark" : "bg-surface-muted text-muted"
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

/**
 * An on/off setting. It is a real `role="switch"` button, so it works with a
 * keyboard (Space or Enter) and announces its state; the invisible padding
 * grows the touch target to 44px without growing the track.
 */
export function Switch({
  checked,
  describedBy,
  disabled = false,
  labelledBy,
  onChange,
}: {
  checked: boolean;
  describedBy?: string;
  disabled?: boolean;
  labelledBy: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      aria-checked={checked}
      aria-describedby={describedBy}
      aria-labelledby={labelledBy}
      className={`group relative inline-flex h-7 w-12 flex-none items-center rounded-full border-0 bg-control-border p-0 transition-colors after:absolute after:-inset-2 after:content-[''] aria-checked:bg-brand motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      role="switch"
      type="button"
    >
      <span
        aria-hidden="true"
        className="ml-1 size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(15_23_42/0.3)] transition-transform group-aria-checked:translate-x-5 motion-reduce:transition-none"
      />
    </button>
  );
}

/** A labelled setting row: text on the left, a control on the right. */
export function SettingRow({
  children,
  description,
  id,
  title,
}: {
  children: ReactNode;
  description: ReactNode;
  id: string;
  title: string;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="m-0 text-body font-semibold text-ink" id={`${id}-label`}>
          {title}
        </p>
        <p className="m-0 mt-0.5 text-label text-muted" id={`${id}-hint`}>
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

/** A text field with a visible label, optional hint and an inline error. */
export function Field({
  children,
  error,
  hint,
  htmlFor,
  label,
}: {
  children: ReactNode;
  error?: string | null;
  hint?: ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className="grid gap-1.5">
      <label className="text-label font-semibold text-ink" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="m-0 text-label text-muted" id={`${htmlFor}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="m-0 text-label text-danger" id={`${htmlFor}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

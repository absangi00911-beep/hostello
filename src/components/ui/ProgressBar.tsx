/**
 * Horizontal progress bar.
 *
 * Give it `value` (out of `max`) for measurable work such as an upload. Leave
 * `value` out, or pass null, for an indeterminate bar that slides back and
 * forth. `label` names the bar for screen readers and is required.
 * The slide and the width transition are turned off for reduced motion.
 */
export function ProgressBar({
  value = null,
  max = 100,
  label,
  className = "",
}: {
  value?: number | null;
  max?: number;
  label: string;
  className?: string;
}) {
  const isDeterminate = typeof value === "number" && Number.isFinite(value) && max > 0;
  const clamped = isDeterminate ? Math.min(Math.max(value, 0), max) : null;
  const percent = clamped === null ? 0 : (clamped / max) * 100;

  return (
    <div
      aria-label={label}
      aria-valuemax={max}
      aria-valuemin={0}
      aria-valuenow={clamped ?? undefined}
      aria-valuetext={clamped === null ? undefined : `${Math.round(percent)}%`}
      className={`relative h-2 w-full overflow-hidden rounded-full bg-surface-muted ${className}`.trim()}
      role="progressbar"
    >
      {clamped === null ? (
        <div className="progress-indeterminate absolute inset-y-0 left-0 w-2/5 rounded-full bg-brand" />
      ) : (
        <div
          className="h-full rounded-full bg-brand motion-safe:transition-[width] motion-safe:duration-300"
          style={{ width: `${percent}%` }}
        />
      )}
    </div>
  );
}

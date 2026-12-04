/**
 * Grey placeholder block shown where content is about to appear.
 *
 * Size it with `className` (for example `h-4 w-3/5`). Rounding defaults to
 * `rounded-md`; pass any `rounded-*` class to change it. Skeletons are hidden
 * from assistive tech, so the page that renders them must announce the loading
 * state once, for example with `PageSkeleton` or a `role="status"` wrapper.
 * A soft highlight sweeps across it (a transformed pseudo-element, so it stays on the
 * compositor); the sweep is switched off for visitors who ask for reduced motion.
 */
export function Skeleton({ className = "" }: { className?: string }) {
  const rounding = /(^|\s)rounded(-|\s|$)/.test(className) ? "" : "rounded-md";
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-surface-muted before:absolute before:inset-0 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/60 before:to-transparent motion-safe:before:animate-[skeleton-shimmer_1.4s_ease-in-out_infinite] ${rounding} ${className}`
        .replace(/\s+/g, " ")
        .trim()}
    />
  );
}

/** A short paragraph of placeholder lines; the last line is shorter. */
export function SkeletonText({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`grid gap-2 ${className}`.trim()}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          className={`h-3.5 ${index === lines - 1 && lines > 1 ? "w-2/3" : "w-full"}`}
          key={index}
        />
      ))}
    </div>
  );
}

/** Image, title and two detail lines: the shape of a hostel or listing card. */
export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className || undefined}>
      <Skeleton className="aspect-[1.28] rounded-xl" />
      <Skeleton className="mt-3 h-4 w-3/5" />
      <Skeleton className="mt-2 h-3 w-2/5" />
      <Skeleton className="mt-3 h-4 w-1/3" />
    </div>
  );
}

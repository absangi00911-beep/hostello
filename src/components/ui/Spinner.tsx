type SpinnerSize = "sm" | "md" | "lg";

const sizes: Record<SpinnerSize, string> = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-10 w-10 border-[3px]",
};

/**
 * Rotating ring for short, indeterminate work (saving a form, fetching a list).
 *
 * The ring takes its colour from the surrounding text, so it matches a button's
 * label and needs no tone prop; wrap it in `text-brand` when used on its own.
 * It stops rotating for visitors who ask for reduced motion.
 *
 * Pass `label` when the spinner is the only signal that something is loading.
 * Leave it off when nearby text already says so, such as a button label, so
 * screen readers do not hear it twice.
 */
export function Spinner({
  size = "md",
  label,
  className = "",
}: {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden={label ? undefined : true}
      className={`inline-flex shrink-0 items-center justify-center ${className}`.trim()}
      role={label ? "status" : undefined}
    >
      <span
        aria-hidden="true"
        className={`${sizes[size]} motion-safe:animate-spin rounded-full border-current border-t-transparent`}
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

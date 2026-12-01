/**
 * Shared class recipes for buttons and button-like links.
 *
 * Every size keeps a 44px minimum touch target. Use these instead of copying
 * long class strings into each component. The global `.btn-secondary` rule in
 * globals.css adds the raised look and focus ring for the secondary variant.
 */
export type ButtonVariant = "primary" | "secondary" | "danger" | "link";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-label",
  lg: "min-h-12 px-5 text-body",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary:
    "btn-secondary border border-control-border bg-surface text-ink hover:bg-surface-muted",
  danger: "btn-danger border border-danger bg-surface text-danger",
  // Text-only action. Keeps the 44px hit area but no box, so it can sit next to a button.
  link: "min-h-11 px-1 text-label text-brand hover:underline",
};

export function buttonClassName(
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
): string {
  if (variant === "link") {
    return `${base} ${variants.link}`;
  }
  return `${base} ${sizes[size]} ${variants[variant]}`;
}

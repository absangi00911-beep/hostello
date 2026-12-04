import Link from "next/link";
import type { ReactNode } from "react";
import { AvatarImage } from "@/components/AvatarImage";
import { initials } from "./format";
import type { HostelloIcon } from "@/components/icons/HostelloIcons";
import { Check } from "lucide-react";

type NoticeTone = "info" | "warning" | "danger";

const noticeTones: Record<NoticeTone, string> = {
  info: "border-transparent bg-brand-soft text-brand-dark",
  warning: "border-transparent bg-warn-soft text-warn-ink",
  danger: "border-danger bg-surface text-danger",
};

/** Inline message. `danger` and `warning` are announced; `info` is polite. */
export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: NoticeTone;
}) {
  return (
    <p
      className={`m-0 rounded-lg border px-3.5 py-3 text-label leading-5 ${noticeTones[tone]}`}
      role={tone === "info" ? "status" : "alert"}
    >
      {children}
    </p>
  );
}

/** A section that failed to load, with a way to try again. Sized for a card body. */
export function SectionError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="grid justify-items-start gap-3" role="alert">
      <p className="m-0 text-label text-danger">{message}</p>
      <button
        className="btn-secondary inline-flex min-h-11 items-center rounded-lg border border-control-border bg-surface px-4 text-label font-semibold text-ink hover:bg-surface-muted"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}

/** What a list shows when it has nothing yet: one clear sentence and one next step. */
export function EmptyPanel({
  actions,
  body,
  icon: Icon,
  title,
}: {
  actions?: ReactNode;
  body: string;
  icon?: HostelloIcon;
  title: string;
}) {
  return (
    <div className="grid justify-items-start gap-1 px-1 py-6 sm:justify-items-center sm:py-10 sm:text-center" role="status">
      {Icon ? (
        <span
          aria-hidden="true"
          className="mb-2 grid size-12 place-items-center rounded-full bg-surface-muted text-muted"
        >
          <Icon size={22} />
        </span>
      ) : null}
      <h2 className="m-0 text-title font-semibold text-ink">{title}</h2>
      <p className="m-0 max-w-[44ch] text-body text-muted">{body}</p>
      {actions ? <div className="mt-4 flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

/**
 * One headline number with a label. Pass `href` to make the whole tile a link
 * to the list the number counts; the tile keeps the same shape either way.
 */
export function StatTile({
  hint,
  href,
  icon: Icon,
  label,
  value,
}: {
  hint?: string;
  href?: string;
  icon: HostelloIcon;
  label: string;
  value: ReactNode;
}) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-label text-muted">
        <Icon aria-hidden="true" className="flex-none" size={16} />
        <span className="min-w-0 truncate">{label}</span>
      </span>
      <span className="mt-3 block text-headline font-semibold tabular-nums text-ink">
        {value}
      </span>
      {hint ? (
        <span className="mt-0.5 block truncate text-meta text-muted">{hint}</span>
      ) : null}
    </>
  );
  const shape = "block min-w-0 rounded-xl border border-line bg-surface p-3.5 sm:p-4";

  return href ? (
    <Link
      className={`${shape} no-underline transition-colors hover:bg-surface-muted motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
      href={href}
    >
      {body}
    </Link>
  ) : (
    <div className={shape}>{body}</div>
  );
}

export type StepState = "done" | "current" | "todo";

export interface ProgressStep {
  label: string;
  hint?: string;
  state: StepState;
  href?: string;
  action?: string;
}

/**
 * A short ordered checklist with connected markers. Completed steps are filled
 * with the brand colour and a check; the current step has a ring; later steps
 * are muted. State is also written as text for assistive technology.
 */
export function ProgressSteps({ steps }: { steps: readonly ProgressStep[] }) {
  return (
    <ol className="m-0 grid list-none p-0">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <li className="relative flex gap-3 pb-4 last:pb-0" key={step.label}>
            {!last ? (
              <span
                aria-hidden="true"
                className={`absolute top-7 bottom-0 left-[13px] w-px ${
                  step.state === "done" ? "bg-brand" : "bg-line-strong"
                }`}
              />
            ) : null}
            <span
              aria-hidden="true"
              className={`relative grid size-7 flex-none place-items-center rounded-full border text-meta font-semibold ${
                step.state === "done"
                  ? "border-brand bg-brand text-white"
                  : step.state === "current"
                    ? "border-brand bg-surface text-brand-dark"
                    : "border-line-strong bg-surface text-muted"
              }`}
            >
              {step.state === "done" ? <Check size={15} strokeWidth={3} /> : index + 1}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="m-0 text-label font-semibold text-ink">
                {step.label}
                <span className="sr-only">
                  {step.state === "done"
                    ? " (done)"
                    : step.state === "current"
                      ? " (next step)"
                      : " (not started)"}
                </span>
              </p>
              {step.hint ? (
                <p className="m-0 mt-0.5 text-meta text-muted">{step.hint}</p>
              ) : null}
              {step.href && step.state !== "done" ? (
                <Link
                  className="mt-1 inline-flex min-h-11 items-center text-label font-semibold text-brand-dark no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  href={step.href}
                >
                  {step.action ?? "Continue"}
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const avatarSizes = {
  sm: { box: "size-9", px: 36, text: "text-label" },
  md: { box: "size-12", px: 48, text: "text-body" },
  lg: { box: "size-20", px: 80, text: "text-headline" },
} as const;

/** Profile photo with an initials fallback. Decorative: the name is always written next to it. */
export function Avatar({
  name,
  size = "md",
  src,
}: {
  name: string;
  size?: keyof typeof avatarSizes;
  src: string | null | undefined;
}) {
  const { box, px, text } = avatarSizes[size];
  return (
    <AvatarImage
      alt=""
      className={`${box} flex-none rounded-full object-cover`}
      fallback={
        <span
          aria-hidden="true"
          className={`grid ${box} flex-none place-items-center rounded-full bg-brand-soft font-bold text-brand-dark ${text}`}
        >
          {initials(name)}
        </span>
      }
      height={px}
      src={src}
      width={px}
    />
  );
}

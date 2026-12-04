import type { ReactNode } from "react";

type CardTag = "section" | "div" | "article" | "aside" | "li";

/**
 * The one container for student content: a white surface with a hairline
 * border and a 12px radius, as DESIGN.md describes. It is flat on purpose;
 * depth is reserved for controls that can be pressed.
 */
export function Card({
  as: Tag = "section",
  children,
  className = "",
  ...rest
}: {
  as?: CardTag;
  children: ReactNode;
  className?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  id?: string;
}) {
  return (
    <Tag
      className={`min-w-0 rounded-xl border border-line bg-surface ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Heading row for a card: title and optional description on the left, one
 * optional action on the right. The action wraps below the text on narrow
 * screens instead of squeezing it.
 */
export function CardHeader({
  action,
  description,
  id,
  title,
}: {
  action?: ReactNode;
  description?: ReactNode;
  id?: string;
  title: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-4 sm:px-5 sm:pt-5">
      <div className="min-w-0">
        <h2 className="m-0 text-body font-semibold text-ink" id={id}>
          {title}
        </h2>
        {description ? (
          <p className="m-0 mt-0.5 text-label text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex-none">{action}</div> : null}
    </div>
  );
}

/** Padding for the body of a card that sits under a CardHeader. */
export const cardBodyClassName = "px-4 pb-4 pt-3 sm:px-5 sm:pb-5";

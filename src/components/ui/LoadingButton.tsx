"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { buttonClassName, type ButtonSize, type ButtonVariant } from "./buttonStyles";
import { Spinner } from "./Spinner";

/**
 * Label that swaps to a spinner plus text while work is in flight.
 * Use it inside a button that already has its own styling.
 */
export function LoadingLabel({
  loading,
  loadingText,
  children,
}: {
  loading: boolean;
  loadingText: string;
  children: ReactNode;
}) {
  if (!loading) return <>{children}</>;
  return (
    <span className="inline-flex items-center gap-2">
      <Spinner size="sm" />
      {loadingText}
    </span>
  );
}

type LoadingButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** True while the action runs. Shows a spinner and ignores further clicks. */
  loading?: boolean;
  /** Replaces the label while loading, for example "Saving…". */
  loadingText?: string;
  className?: string;
};

/**
 * Button with a built-in loading state.
 *
 * While `loading` is true it stays focusable (`aria-disabled`, not `disabled`)
 * so keyboard users do not lose their place, but clicks and form submits are
 * ignored so the action cannot run twice. Width is kept steady by rendering the
 * spinner beside the label instead of replacing the button.
 */
export function LoadingButton({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  className = "",
  disabled,
  onClick,
  type = "button",
  children,
  ...rest
}: LoadingButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...rest}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      className={`${buttonClassName(variant, size)} ${className}`.trim()}
      disabled={disabled}
      onClick={handleClick}
      type={type}
    >
      {loading ? <Spinner size="sm" /> : null}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

import type { ReactNode } from "react";
import { Spinner } from "./Spinner";

/**
 * Button label that swaps to a spinner plus text while work is in flight.
 *
 * Put it inside a button that already has its own styling and `disabled`
 * handling; it only changes what the button says. The spinner is hidden from
 * assistive tech because the new text already announces the state.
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

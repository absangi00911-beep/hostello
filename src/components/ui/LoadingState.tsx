import { Spinner } from "./Spinner";

/**
 * Spinner plus message for a panel or list that is fetching its data.
 *
 * It announces itself politely to screen readers. Pass `announce={false}` when
 * a parent already has `role="status"`, so the message is not read twice.
 * Pass the text colour and spacing you need through `className`.
 */
export function LoadingState({
  message,
  className = "",
  announce = true,
  size = "sm",
}: {
  message: string;
  className?: string;
  announce?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={`flex items-center gap-2 ${className}`.trim()}
      role={announce ? "status" : undefined}
    >
      <Spinner className="text-brand" size={size} />
      <span>{message}</span>
    </div>
  );
}

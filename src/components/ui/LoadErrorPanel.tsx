/**
 * Full-section message for "could not load this" with a retry action. One shape for every page
 * so errors look, sound and behave the same; the message must say what failed in plain words.
 */
export function LoadErrorPanel({
  message,
  onRetry,
  retryLabel = "Try again",
}: {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
}) {
  return (
    <section
      className="rounded-xl border border-danger bg-surface p-6 text-danger"
      role="alert"
    >
      <p className="m-0 text-body">{message}</p>
      <button
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-current bg-transparent px-4 py-2 font-semibold text-current btn-secondary"
        onClick={onRetry}
        type="button"
      >
        {retryLabel}
      </button>
    </section>
  );
}

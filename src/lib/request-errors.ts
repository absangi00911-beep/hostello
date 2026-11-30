/**
 * Turns whatever a failed request threw into text a student or host can act on.
 *
 * When `fetch` itself fails (no signal, dropped mobile data, a connection reset)
 * the browser throws a `TypeError` carrying its own wording: "Failed to fetch" in
 * Chrome, "Load failed" in Safari, "NetworkError when attempting to fetch
 * resource." in Firefox. None of that tells a person what happened, so show the
 * call site's own fallback copy plus a hint that points at the real cause.
 *
 * Any other `Error` is one this app threw on purpose, usually carrying a message
 * from the server, so its text is kept as written.
 */
export function describeRequestError(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    // Some fallbacks already end in "Please try again."; don't say it twice.
    const lead = endWithPunctuation(withoutRetryAdvice(fallback));
    return `${lead ? `${lead} ` : ""}Check your connection and try again.`;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

function withoutRetryAdvice(text: string): string {
  return text.trim().replace(/\s*(?:please\s+)?try again(?:\s+later)?[.!]?$/i, "");
}

function endWithPunctuation(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length === 0) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

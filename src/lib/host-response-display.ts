// Path: src/lib/host-response-display.ts
//
// Decides whether a host's response metrics are shown to students, and what they say.
//
// With one or two conversations a rate can only read 0%, 50% or 100%, and a conversation that
// started seconds ago counts as unanswered. Showing that publicly would label a new host "0%" for
// a question they have not had time to read. So nothing is shown until there is enough history to
// mean something. Lower this to 1 to show the metrics from the first conversation.
export const MIN_RESPONSE_THREADS = 3;

export interface HostResponseSummaryInput {
  guestStartedThreadCount: number;
  repliedThreadCount: number;
  medianResponseSeconds: number | null;
}

export interface PublicResponseMetrics {
  /** Whole percent of student-started conversations the host has replied to. */
  responseRate: number;
  /** Median seconds to a first reply, or null when no one has been answered yet. */
  medianResponseSeconds: number | null;
}

export function getPublicResponseMetrics(
  summary: HostResponseSummaryInput | null | undefined,
): PublicResponseMetrics | null {
  if (!summary || summary.guestStartedThreadCount < MIN_RESPONSE_THREADS) return null;

  return {
    responseRate: Math.round((summary.repliedThreadCount / summary.guestStartedThreadCount) * 100),
    medianResponseSeconds: summary.medianResponseSeconds,
  };
}

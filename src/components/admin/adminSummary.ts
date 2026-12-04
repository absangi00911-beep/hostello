import { readAdminError } from "./adminListings";

export interface AdminSummary {
  pendingListings: number;
  pendingVerifications: number;
  reportedRoommatePosts: number;
  payoutsAwaitingApproval: number;
  payoutsAwaitingTransfer: number;
  openPaymentEvents: number;
  uncertainRefunds: number;
  blockedDeletions: number;
  deadPaymentEmails: number;
}

const KEYS: ReadonlyArray<keyof AdminSummary> = [
  "pendingListings",
  "pendingVerifications",
  "reportedRoommatePosts",
  "payoutsAwaitingApproval",
  "payoutsAwaitingTransfer",
  "openPaymentEvents",
  "uncertainRefunds",
  "blockedDeletions",
  "deadPaymentEmails",
];

export function parseAdminSummary(payload: unknown): AdminSummary | null {
  if (typeof payload !== "object" || payload === null) return null;
  const data = (payload as { data?: unknown }).data;
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  const result = {} as AdminSummary;
  for (const key of KEYS) {
    const value = record[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
    result[key] = value;
  }
  return result;
}

export async function fetchAdminSummary(signal?: AbortSignal): Promise<AdminSummary> {
  const response = await fetch("/api/admin/summary", { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load the summary."));
  const parsed = parseAdminSummary(payload);
  if (!parsed) throw new Error("Could not load the summary.");
  return parsed;
}

/** Nav badge counts keyed by destination. Only queues that need a human decision appear. */
export function navBadgeCounts(summary: AdminSummary | null): Record<string, number> {
  if (!summary) return {};
  return {
    "/admin/listings": summary.pendingListings,
    "/admin/verifications": summary.pendingVerifications,
    "/admin/roommate-reports": summary.reportedRoommatePosts,
    "/admin/payouts": summary.payoutsAwaitingApproval + summary.payoutsAwaitingTransfer,
    "/admin/refunds": summary.uncertainRefunds,
    "/admin/payment-events": summary.openPaymentEvents,
    "/admin/follow-ups": summary.blockedDeletions + summary.deadPaymentEmails,
  };
}

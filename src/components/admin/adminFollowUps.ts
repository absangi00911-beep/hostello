import { readAdminError } from "./adminListings";

export interface BlockedDeletion {
  id: string;
  name: string | null;
  role: string | null;
  reason: string | null;
  attempts: number;
  requestedAt: string;
}
export interface DeadEmail {
  id: string;
  template: string;
  hostelName: string | null;
  attempts: number;
  errorCode: string | null;
  failedAt: string;
}
export interface LatePayment {
  id: string;
  reason: string;
  outcome: string;
  amount: number;
  currency: string;
  hostelName: string | null;
  recordedAt: string;
}
export interface AdminFollowUps {
  blockedDeletions: { total: number; items: BlockedDeletion[] };
  deadEmails: { total: number; items: DeadEmail[] };
  latePayments: LatePayment[];
}

/** What is blocking a deletion, in plain words, and the admin page that can clear it. */
export function deletionBlockInfo(reason: string | null): { label: string; href: string | null } {
  switch (reason) {
    case "unpaid_payout":
      return { label: "The owner has a payout that is not settled yet.", href: "/admin/payouts" };
    case "refund_reconciliation":
      return { label: "A refund for this person is unresolved.", href: "/admin/refunds" };
    case "active_bookings":
      return { label: "They still have active or upcoming bookings.", href: "/admin/bookings" };
    case "pending_subscription":
      return { label: "A subscription payment is still pending.", href: null };
    default:
      return { label: "The system could not finish this deletion.", href: null };
  }
}

const TEMPLATE_LABEL: Record<string, string> = {
  BOOKING_REQUEST_EMAIL_TO_OWNER: "Booking request email to the owner",
  BOOKING_REQUEST_EMAIL_TO_STUDENT: "Booking confirmation email to the student",
};
export const deadEmailLabel = (template: string) => TEMPLATE_LABEL[template] ?? template;

export const latePaymentLabel = (reason: string, outcome: string) =>
  `${reason === "ABANDONED_CHECKOUT" ? "Paid after an abandoned checkout" : "Paid after the booking was cancelled"} · ${
    outcome === "REINSTATED" ? "booking reinstated" : "refund required"
  }`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
const str = (v: unknown) => (typeof v === "string" ? v : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function parseAdminFollowUps(payload: unknown): AdminFollowUps | null {
  if (!isRecord(payload) || !isRecord(payload.data)) return null;
  const d = payload.data;
  const bd = d.blockedDeletions;
  const de = d.deadEmails;
  if (!isRecord(bd) || !isRecord(de) || !Array.isArray(bd.items) || !Array.isArray(de.items)) return null;
  if (!Array.isArray(d.latePayments) || num(bd.total) === null || num(de.total) === null) return null;

  const blocked: BlockedDeletion[] = [];
  for (const raw of bd.items) {
    if (!isRecord(raw) || !str(raw.id) || !str(raw.requestedAt) || num(raw.attempts) === null) return null;
    blocked.push({
      id: raw.id as string, name: str(raw.name), role: str(raw.role), reason: str(raw.reason),
      attempts: raw.attempts as number, requestedAt: raw.requestedAt as string,
    });
  }
  const dead: DeadEmail[] = [];
  for (const raw of de.items) {
    if (!isRecord(raw) || !str(raw.id) || !str(raw.template) || !str(raw.failedAt) || num(raw.attempts) === null) return null;
    dead.push({
      id: raw.id as string, template: raw.template as string, hostelName: str(raw.hostelName),
      attempts: raw.attempts as number, errorCode: str(raw.errorCode), failedAt: raw.failedAt as string,
    });
  }
  const late: LatePayment[] = [];
  for (const raw of d.latePayments) {
    if (
      !isRecord(raw) || !str(raw.id) || !str(raw.reason) || !str(raw.outcome) ||
      !str(raw.recordedAt) || num(raw.amount) === null
    ) return null;
    late.push({
      id: raw.id as string, reason: raw.reason as string, outcome: raw.outcome as string,
      amount: raw.amount as number, currency: str(raw.currency) ?? "PKR",
      hostelName: str(raw.hostelName), recordedAt: raw.recordedAt as string,
    });
  }
  return {
    blockedDeletions: { total: bd.total as number, items: blocked },
    deadEmails: { total: de.total as number, items: dead },
    latePayments: late,
  };
}

export async function fetchAdminFollowUps(signal?: AbortSignal): Promise<AdminFollowUps> {
  const response = await fetch("/api/admin/follow-ups", { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load follow-ups."));
  const parsed = parseAdminFollowUps(payload);
  if (!parsed) throw new Error("Could not load follow-ups.");
  return parsed;
}

import { UNPAID_BOOKING_HOLD_MINUTES } from "@/lib/payment-window";
/**
 * The decisions behind the student overview, kept free of React so they can be
 * tested directly: which stay to feature, and what needs the student's
 * attention right now.
 */
import { daysUntil, pluralize } from "./kit/format";
import {
  needsPayment,
  tripPhase,
  type AlertsSummary,
  type StudentBooking,
  type StudentProfile,
  type UnreadConversations,
} from "./student-data";

/** The stay to feature: one in progress, else the soonest upcoming, else the soonest pending request. */
export function pickNextStay(bookings: readonly StudentBooking[], now: number): StudentBooking | null {
  const byStart = (a: StudentBooking, b: StudentBooking) =>
    Date.parse(a.checkIn) - Date.parse(b.checkIn);
  const inPhase = (phase: ReturnType<typeof tripPhase>) =>
    bookings.filter((booking) => tripPhase(booking, now) === phase).sort(byStart);

  return inPhase("current")[0] ?? inPhase("upcoming")[0] ?? inPhase("pending")[0] ?? null;
}

export type AttentionIcon = "payment" | "waiting" | "verify" | "message" | "alert" | "mail";

export interface AttentionItem {
  id: string;
  icon: AttentionIcon;
  /** `warning` means the student must act; `info` means something good or neutral is waiting. */
  tone: "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

export interface AttentionInput {
  profile: StudentProfile | null;
  bookings: readonly StudentBooking[] | null;
  alerts: AlertsSummary | null;
  unread: UnreadConversations | null;
}

/**
 * Things the student can act on, most urgent first. A source that has not
 * loaded (or failed) contributes nothing; the caller decides whether that
 * means "still loading" or "could not check".
 */
export function buildAttentionItems(
  { alerts, bookings, profile, unread }: AttentionInput,
  now: number,
): AttentionItem[] {
  const items: AttentionItem[] = [];

  if (bookings) {
    const unpaid = bookings.find(needsPayment);
    if (unpaid) {
      items.push({
        id: `pay-${unpaid.id}`,
        icon: "payment",
        tone: "warning",
        title: unpaid.paymentStatus === "FAILED" ? "Payment didn't go through" : "Payment due",
        detail: `${unpaid.hostel.name} · ${
          unpaid.paymentStatus === "FAILED"
            ? `retry within ${UNPAID_BOOKING_HOLD_MINUTES} minutes to keep your seat`
            : `pay within ${UNPAID_BOOKING_HOLD_MINUTES} minutes to keep your seat`
        }`,
        href: `/bookings/${encodeURIComponent(unpaid.id)}`,
      });
    }

    const waiting = bookings.filter(
      (booking) =>
        tripPhase(booking, now) === "pending" && booking.paymentStatus === "PAID",
    );
    if (waiting[0]) {
      items.push({
        id: `wait-${waiting[0].id}`,
        icon: "waiting",
        tone: "info",
        title:
          waiting.length === 1
            ? "Waiting for the host to confirm"
            : `${waiting.length} requests waiting for hosts`,
        detail:
          waiting.length === 1
            ? `${waiting[0].hostel.name} · starts in ${Math.max(0, daysUntil(waiting[0].checkIn, now))} days`
            : "Open a request to see its status",
        href: `/bookings/${encodeURIComponent(waiting[0].id)}`,
      });
    }
  }

  if (unread && unread.conversations > 0) {
    items.push({
      id: "messages",
      icon: "message",
      tone: "info",
      title: `${pluralize(unread.conversations, "conversation")} with new messages`,
      detail: "Reply to hosts to keep things moving",
      href: "/messages",
    });
  }

  if (alerts && alerts.matched > 0) {
    items.push({
      id: "alerts",
      icon: "alert",
      tone: "info",
      title: alerts.matched === 1 ? "A hostel matches your alert" : `${alerts.matched} alerts have matches`,
      detail: "Rooms are open for the dates you asked about",
      href: "/student/availability-alerts",
    });
  }

  if (profile) {
    const status = profile.verificationStatus ?? "NONE";
    if (status === "REJECTED") {
      items.push({
        id: "verify",
        icon: "verify",
        tone: "warning",
        title: "Student verification needs another look",
        detail: "Send a clearer document to earn the verified badge",
        href: "/profile/verification",
      });
    } else if (status === "NONE") {
      items.push({
        id: "verify",
        icon: "verify",
        tone: "info",
        title: "Verify your student status",
        detail: "Hosts trust verified students, and it takes about two minutes",
        href: "/profile/verification",
      });
    }
    if (!profile.emailVerified) {
      items.push({
        id: "email",
        icon: "mail",
        tone: "warning",
        title: "Confirm your email address",
        detail: "Booking updates are sent there",
        href: "/profile",
      });
    }
  }

  // Warnings first, then in the order above.
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => Number(b.item.tone === "warning") - Number(a.item.tone === "warning") || a.index - b.index)
    .map(({ item }) => item);
}

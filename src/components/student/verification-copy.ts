import type { StatusTone } from "@/components/ui/StatusBadge";

export type VerificationStatusCode = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

/** Wording for each verification state, shared by Settings and the verification page. */
export const verificationCopy: Record<
  VerificationStatusCode,
  { label: string; tone: StatusTone; body: string; action: string | null }
> = {
  NONE: {
    label: "Not verified",
    tone: "neutral",
    body: "Upload your student ID to earn the verified badge. Hosts see it on your booking requests.",
    action: "Verify student status",
  },
  PENDING: {
    label: "In review",
    tone: "warning",
    body: "We are checking your document. You will get a notification when it is done.",
    action: "View submission",
  },
  APPROVED: {
    label: "Verified student",
    tone: "info",
    body: "Your badge is shown to hosts on every booking request.",
    action: null,
  },
  REJECTED: {
    label: "Needs another look",
    tone: "danger",
    body: "The last document could not be accepted. Send a clearer photo to try again.",
    action: "Send a new document",
  },
};

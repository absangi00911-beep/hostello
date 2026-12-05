import { readAdminError } from "./adminListings";
import type { AdminUser } from "./adminUsers";

export interface AdminUserDetail {
  id: string;
  name: string;
  email: string;
  role: AdminUser["role"];
  city: string | null;
  emailVerified: boolean;
  studentVerified: boolean;
  verificationStatus: string;
  createdAt: string;
  deletionRequested: boolean;
  suspended: boolean;
  suspendedReason: string | null;
  suspendedAt: string | null;
  suspendedByName: string | null;
  deletionJob: { status: string; reason: string | null; requestedAt: string } | null;
  counts: { bookings: number; hostels: number; reviews: number };
  bookings: {
    id: string;
    status: string;
    paymentStatus: string;
    checkIn: string;
    checkOut: string;
    total: number;
    hostelName: string;
  }[];
  hostels: { id: string; name: string; status: string; featured: boolean; city: string }[];
  history: {
    id: string;
    action: string;
    actorName: string | null;
    detail: string | null;
    createdAt: string;
  }[];
}

const VERIFICATION_LABEL: Record<string, string> = {
  NONE: "Not submitted",
  PENDING: "Waiting for review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};
export const verificationLabel = (status: string) => VERIFICATION_LABEL[status] ?? status;

const LISTING_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Pending review",
  ACTIVE: "Live",
  SUSPENDED: "Suspended",
};
export const listingStatusLabel = (status: string) => LISTING_STATUS_LABEL[status] ?? status;

/** The list row shape, so the same suspend and sign-out controls work on this page. */
export function toListUser(detail: AdminUserDetail): AdminUser {
  return {
    id: detail.id,
    name: detail.name,
    email: detail.email,
    role: detail.role,
    city: detail.city,
    emailVerified: detail.emailVerified,
    studentVerified: detail.studentVerified,
    deletionRequested: detail.deletionRequested,
    suspended: detail.suspended,
    suspendedReason: detail.suspendedReason,
    createdAt: detail.createdAt,
    bookingCount: detail.counts.bookings,
    hostelCount: detail.counts.hostels,
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const str = (v: unknown) => (typeof v === "string" ? v : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function parseAdminUserDetail(payload: unknown): AdminUserDetail | null {
  if (!isRecord(payload) || !isRecord(payload.data)) return null;
  const d = payload.data;
  const role = str(d.role);
  if (
    !str(d.id) || !str(d.name) || !str(d.email) || !str(d.createdAt) || !str(d.verificationStatus) ||
    (role !== "STUDENT" && role !== "OWNER" && role !== "ADMIN") ||
    typeof d.emailVerified !== "boolean" || typeof d.studentVerified !== "boolean" ||
    typeof d.deletionRequested !== "boolean" || typeof d.suspended !== "boolean" ||
    !isRecord(d.counts) || num(d.counts.bookings) === null || num(d.counts.hostels) === null ||
    num(d.counts.reviews) === null ||
    !Array.isArray(d.bookings) || !Array.isArray(d.hostels) || !Array.isArray(d.history)
  ) {
    return null;
  }

  const bookings: AdminUserDetail["bookings"] = [];
  for (const raw of d.bookings) {
    if (
      !isRecord(raw) || !str(raw.id) || !str(raw.status) || !str(raw.paymentStatus) ||
      !str(raw.checkIn) || !str(raw.checkOut) || num(raw.total) === null || !str(raw.hostelName)
    ) return null;
    bookings.push({
      id: raw.id as string, status: raw.status as string, paymentStatus: raw.paymentStatus as string,
      checkIn: raw.checkIn as string, checkOut: raw.checkOut as string, total: raw.total as number,
      hostelName: raw.hostelName as string,
    });
  }
  const hostels: AdminUserDetail["hostels"] = [];
  for (const raw of d.hostels) {
    if (!isRecord(raw) || !str(raw.id) || !str(raw.name) || !str(raw.status) || typeof raw.featured !== "boolean") return null;
    hostels.push({
      id: raw.id as string, name: raw.name as string, status: raw.status as string,
      featured: raw.featured, city: str(raw.city) ?? "",
    });
  }
  const history: AdminUserDetail["history"] = [];
  for (const raw of d.history) {
    if (!isRecord(raw) || !str(raw.id) || !str(raw.action) || !str(raw.createdAt)) return null;
    history.push({
      id: raw.id as string, action: raw.action as string, actorName: str(raw.actorName),
      detail: str(raw.detail), createdAt: raw.createdAt as string,
    });
  }
  const job = isRecord(d.deletionJob) && str(d.deletionJob.status) && str(d.deletionJob.requestedAt)
    ? {
        status: d.deletionJob.status as string,
        reason: str(d.deletionJob.reason),
        requestedAt: d.deletionJob.requestedAt as string,
      }
    : null;

  return {
    id: d.id as string, name: d.name as string, email: d.email as string, role,
    city: str(d.city), emailVerified: d.emailVerified, studentVerified: d.studentVerified,
    verificationStatus: d.verificationStatus as string, createdAt: d.createdAt as string,
    deletionRequested: d.deletionRequested, suspended: d.suspended,
    suspendedReason: str(d.suspendedReason), suspendedAt: str(d.suspendedAt),
    suspendedByName: str(d.suspendedByName), deletionJob: job,
    counts: {
      bookings: (d.counts as Record<string, number>).bookings,
      hostels: (d.counts as Record<string, number>).hostels,
      reviews: (d.counts as Record<string, number>).reviews,
    },
    bookings, hostels, history,
  };
}

export async function fetchAdminUserDetail(id: string, signal?: AbortSignal): Promise<AdminUserDetail> {
  const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load this user."));
  const parsed = parseAdminUserDetail(payload);
  if (!parsed) throw new Error("Could not load this user.");
  return parsed;
}

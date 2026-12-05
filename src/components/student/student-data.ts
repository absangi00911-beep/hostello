/**
 * Types and defensive parsers for the student API responses. Each parser
 * returns `null` instead of throwing so a malformed response shows a normal
 * "could not load" state rather than breaking the page.
 */
import { daysUntil } from "./kit/format";
import type { HostelListing } from "@/components/home/HostelRow";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readApiError(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string" ? value.error : null;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/* ------------------------------------------------------------------ profile */

export const VERIFICATION_STATUSES = ["NONE", "PENDING", "APPROVED", "REJECTED"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export interface StudentProfile {
  name: string;
  email: string | null;
  avatar: string | null;
  city: string | null;
  bio?: string;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  /** False for accounts that sign in with an email code and have no password. */
  hasPassword: boolean;
  verificationStatus?: VerificationStatus;
  /** Price alert emails. On unless the user has turned them off. */
  emailNotifications: boolean;
  createdAt: string;
  counts: {
    bookings: number;
    favorites: number;
    reviews: number;
    priceAlerts: number;
  };
}

function readCount(counts: Record<string, unknown>, key: string, required: boolean) {
  const value = counts[key];
  if (value === undefined && !required) return 0;
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

export function parseProfile(value: unknown): StudentProfile | null {
  if (
    !isRecord(value) ||
    !isRecord(value.data) ||
    typeof value.data.name !== "string" ||
    (typeof value.data.avatar !== "string" && value.data.avatar !== null) ||
    (typeof value.data.city !== "string" && value.data.city !== null) ||
    typeof value.data.createdAt !== "string" ||
    !Number.isFinite(Date.parse(value.data.createdAt)) ||
    !isRecord(value.data._count)
  ) {
    return null;
  }

  const counts = value.data._count;
  const bookings = readCount(counts, "bookings", true);
  const favorites = readCount(counts, "favorites", true);
  const reviews = readCount(counts, "reviews", true);
  const priceAlerts = readCount(counts, "priceAlerts", false);
  if (bookings === null || favorites === null || reviews === null || priceAlerts === null) {
    return null;
  }

  const bio =
    typeof value.data.bio === "string" && value.data.bio.trim()
      ? value.data.bio.trim()
      : undefined;
  const rawStatus = value.data.verificationStatus;

  return {
    name: value.data.name,
    email: typeof value.data.email === "string" ? value.data.email : null,
    avatar: value.data.avatar,
    city: value.data.city,
    bio,
    emailVerified: Boolean(value.data.emailVerified),
    phone: typeof value.data.phone === "string" && value.data.phone ? value.data.phone : null,
    phoneVerified: Boolean(value.data.phoneVerified),
    hasPassword: value.data.hasPassword !== false,
    verificationStatus: VERIFICATION_STATUSES.find((status) => status === rawStatus),
    emailNotifications: value.data.emailNotifications !== false,
    createdAt: value.data.createdAt,
    counts: { bookings, favorites, reviews, priceAlerts },
  };
}

/* ----------------------------------------------------------------- bookings */

export const bookingStatuses = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
} as const;

export type BookingStatus = keyof typeof bookingStatuses;
export type PaymentStatusCode =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

const PAYMENT_CODES: readonly PaymentStatusCode[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
];

export interface StudentBooking {
  id: string;
  checkIn: string;
  checkOut: string;
  status: BookingStatus;
  paymentStatus: PaymentStatusCode | null;
  months: number | null;
  guests: number | null;
  total: number | null;
  hostel: {
    name: string;
    slug: string;
    coverImage: string | null;
    city: string;
  };
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && Object.hasOwn(bookingStatuses, value);
}

function parseBooking(value: unknown): StudentBooking | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.checkIn !== "string" ||
    !Number.isFinite(Date.parse(value.checkIn)) ||
    typeof value.checkOut !== "string" ||
    !Number.isFinite(Date.parse(value.checkOut)) ||
    Date.parse(value.checkOut) <= Date.parse(value.checkIn) ||
    !isBookingStatus(value.status) ||
    !isRecord(value.hostel) ||
    typeof value.hostel.name !== "string" ||
    typeof value.hostel.slug !== "string" ||
    typeof value.hostel.city !== "string" ||
    (typeof value.hostel.coverImage !== "string" && value.hostel.coverImage !== null)
  ) {
    return null;
  }

  return {
    id: value.id,
    checkIn: value.checkIn,
    checkOut: value.checkOut,
    status: value.status,
    paymentStatus: PAYMENT_CODES.find((code) => code === value.paymentStatus) ?? null,
    months: isFiniteNumber(value.months) ? value.months : null,
    guests: isFiniteNumber(value.guests) ? value.guests : null,
    total: isFiniteNumber(value.total) ? value.total : null,
    hostel: {
      name: value.hostel.name,
      slug: value.hostel.slug,
      coverImage: value.hostel.coverImage,
      city: value.hostel.city,
    },
  };
}

export interface BookingsPage {
  data: StudentBooking[];
  page: number;
  hasMore: boolean;
}

export function parseBookingsPage(value: unknown): BookingsPage | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.data) ||
    typeof value.page !== "number" ||
    !Number.isInteger(value.page) ||
    value.page < 1 ||
    typeof value.hasMore !== "boolean" ||
    (value.hasMore && value.data.length === 0)
  ) {
    return null;
  }
  const data: StudentBooking[] = [];
  for (const item of value.data) {
    const booking = parseBooking(item);
    if (!booking) return null;
    data.push(booking);
  }
  return { data, page: value.page, hasMore: value.hasMore };
}

/** Where a booking sits in the student's timeline right now. */
export type TripPhase = "current" | "upcoming" | "pending" | "past" | "cancelled";

export function tripPhase(booking: StudentBooking, now: number): TripPhase {
  if (booking.status === "CANCELLED") return "cancelled";
  if (booking.status === "COMPLETED") return "past";
  const untilEnd = daysUntil(booking.checkOut, now);
  if (untilEnd < 0) return "past";
  if (booking.status === "PENDING") return "pending";
  return daysUntil(booking.checkIn, now) <= 0 ? "current" : "upcoming";
}

/** Plain-language timing for a trip: "Starts in 12 days", "Staying now", "Ended 3 days ago". */
export function describeTripTiming(booking: StudentBooking, now: number): string | null {
  switch (tripPhase(booking, now)) {
    case "current": {
      const left = daysUntil(booking.checkOut, now);
      return left <= 0 ? "Check-out today" : `Staying now · ${left} ${left === 1 ? "day" : "days"} left`;
    }
    case "upcoming":
    case "pending": {
      const days = daysUntil(booking.checkIn, now);
      if (days <= 0) return "Starts today";
      if (days === 1) return "Starts tomorrow";
      return `Starts in ${days} days`;
    }
    case "past": {
      const ago = -daysUntil(booking.checkOut, now);
      return ago <= 0 ? "Ended today" : `Ended ${ago} ${ago === 1 ? "day" : "days"} ago`;
    }
    default:
      return null;
  }
}

/** True while the student still owes a payment on a booking that can be paid. */
export function needsPayment(booking: StudentBooking): boolean {
  return (
    (booking.status === "PENDING" || booking.status === "CONFIRMED") &&
    (booking.paymentStatus === "PENDING" || booking.paymentStatus === "FAILED")
  );
}

/* ---------------------------------------------------------------- favorites */

export interface FavoritesPage {
  data: HostelListing[];
  page: number;
  hasMore: boolean;
  total: number;
}

function isHostelListing(value: unknown): value is HostelListing {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.slug === "string" &&
    typeof value.name === "string" &&
    typeof value.city === "string" &&
    (typeof value.area === "string" || value.area === null) &&
    isFiniteNumber(value.pricePerMonth) &&
    (typeof value.coverImage === "string" || value.coverImage === null) &&
    Array.isArray(value.images) &&
    value.images.every((image) => typeof image === "string") &&
    isFiniteNumber(value.rating) &&
    isFiniteNumber(value.reviewCount)
  );
}

export function parseFavoritesPage(value: unknown): FavoritesPage | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.data) ||
    !value.data.every(isHostelListing) ||
    typeof value.page !== "number" ||
    !Number.isInteger(value.page) ||
    value.page < 1 ||
    typeof value.hasMore !== "boolean" ||
    (value.hasMore && value.data.length === 0)
  ) {
    return null;
  }
  return {
    data: value.data,
    page: value.page,
    hasMore: value.hasMore,
    total: isFiniteNumber(value.total) ? value.total : value.data.length,
  };
}

/* ------------------------------------------------------------ notifications */

export interface NotificationPreview {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  bookingId: string | null;
}

export interface NotificationsPreview {
  items: NotificationPreview[];
  unreadCount: number;
}

export function parseNotificationsPreview(value: unknown): NotificationsPreview | null {
  if (!isRecord(value) || !Array.isArray(value.data) || !isFiniteNumber(value.unreadCount)) {
    return null;
  }
  const items: NotificationPreview[] = [];
  for (const item of value.data) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.type !== "string" ||
      typeof item.title !== "string" ||
      typeof item.message !== "string" ||
      typeof item.read !== "boolean" ||
      typeof item.createdAt !== "string"
    ) {
      return null;
    }
    items.push({
      id: item.id,
      type: item.type,
      title: item.title,
      message: item.message,
      read: item.read,
      createdAt: item.createdAt,
      bookingId: typeof item.bookingId === "string" ? item.bookingId : null,
    });
  }
  return { items, unreadCount: Math.max(0, Math.floor(value.unreadCount)) };
}

/* ------------------------------------------------------------ small summaries */

export interface AlertsSummary {
  total: number;
  active: number;
  matched: number;
}

export function parseAlertsSummary(value: unknown): AlertsSummary | null {
  if (!isRecord(value) || !Array.isArray(value.data) || !isFiniteNumber(value.total)) {
    return null;
  }
  let active = 0;
  let matched = 0;
  for (const item of value.data) {
    if (!isRecord(item)) return null;
    if (item.status === "ACTIVE") active += 1;
    if (item.isMatched === true && item.status !== "EXPIRED") matched += 1;
  }
  return { total: value.total, active, matched };
}

export interface UnreadConversations {
  /** Conversations that have at least one unread message. */
  conversations: number;
}

export function parseUnreadConversations(value: unknown): UnreadConversations | null {
  if (!isRecord(value) || !isFiniteNumber(value.total)) return null;
  return { conversations: Math.max(0, Math.floor(value.total)) };
}

/* ------------------------------------------------------------- price alerts */

export interface PriceAlert {
  id: string;
  targetPrice: number;
  active: boolean;
  hostel: {
    id: string;
    name: string;
    slug: string;
    city: string;
    coverImage: string | null;
    pricePerMonth: number;
  };
}

export function parsePriceAlert(value: unknown): PriceAlert | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isFiniteNumber(value.targetPrice) ||
    typeof value.active !== "boolean" ||
    !isRecord(value.hostel)
  ) {
    return null;
  }
  const hostel = value.hostel;
  if (
    typeof hostel.id !== "string" ||
    typeof hostel.name !== "string" ||
    typeof hostel.slug !== "string" ||
    typeof hostel.city !== "string" ||
    !isFiniteNumber(hostel.pricePerMonth)
  ) {
    return null;
  }
  return {
    id: value.id,
    targetPrice: value.targetPrice,
    active: value.active,
    hostel: {
      id: hostel.id,
      name: hostel.name,
      slug: hostel.slug,
      city: hostel.city,
      coverImage: typeof hostel.coverImage === "string" ? hostel.coverImage : null,
      pricePerMonth: hostel.pricePerMonth,
    },
  };
}

export function parsePriceAlerts(value: unknown): PriceAlert[] | null {
  if (!isRecord(value) || !Array.isArray(value.data)) return null;
  const alerts = value.data.map(parsePriceAlert);
  return alerts.every((alert): alert is PriceAlert => alert !== null) ? alerts : null;
}

/** True when the hostel already costs no more than the student's target. */
export function isAtOrBelowTarget(alert: PriceAlert): boolean {
  return alert.hostel.pricePerMonth <= alert.targetPrice;
}

/* ------------------------------------------------------------------ reviews */

export interface StudentReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  cleanliness: number;
  location: number;
  value: number;
  safety: number;
  ownerReply: string | null;
  createdAt: string;
  hostel: { id: string; name: string; slug: string; city: string };
}

export function parseStudentReview(value: unknown): StudentReview | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isFiniteNumber(value.rating) ||
    typeof value.comment !== "string" ||
    typeof value.createdAt !== "string" ||
    !isRecord(value.hostel) ||
    typeof value.hostel.id !== "string" ||
    typeof value.hostel.name !== "string" ||
    typeof value.hostel.slug !== "string"
  ) {
    return null;
  }
  const part = (key: string) => (isFiniteNumber(value[key]) ? (value[key] as number) : 0);
  return {
    id: value.id,
    rating: value.rating,
    title: typeof value.title === "string" && value.title ? value.title : null,
    comment: value.comment,
    cleanliness: part("cleanliness"),
    location: part("location"),
    value: part("value"),
    safety: part("safety"),
    ownerReply: typeof value.ownerReply === "string" && value.ownerReply ? value.ownerReply : null,
    createdAt: value.createdAt,
    hostel: {
      id: value.hostel.id,
      name: value.hostel.name,
      slug: value.hostel.slug,
      city: typeof value.hostel.city === "string" ? value.hostel.city : "",
    },
  };
}

export function parseStudentReviews(value: unknown): StudentReview[] | null {
  if (!isRecord(value) || !Array.isArray(value.data)) return null;
  const reviews = value.data.map(parseStudentReview);
  return reviews.every((review): review is StudentReview => review !== null) ? reviews : null;
}

/** Completed stays whose hostel the student has not reviewed yet, one per hostel. */
export function staysAwaitingReview(
  bookings: StudentBooking[],
  reviews: StudentReview[],
): StudentBooking[] {
  const reviewed = new Set(reviews.map((review) => review.hostel.slug));
  const seen = new Set<string>();
  return bookings.filter((booking) => {
    if (booking.status !== "COMPLETED" || reviewed.has(booking.hostel.slug) || seen.has(booking.hostel.slug)) {
      return false;
    }
    seen.add(booking.hostel.slug);
    return true;
  });
}

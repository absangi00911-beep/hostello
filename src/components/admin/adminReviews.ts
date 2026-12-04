import { readAdminError } from "./adminListings";

export const ADMIN_REVIEW_TABS = [
  { value: "all", label: "Newest" },
  { value: "low", label: "Low ratings (1–2)" },
] as const;
export type AdminReviewFilter = (typeof ADMIN_REVIEW_TABS)[number]["value"];

export interface AdminReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  ownerReply: string | null;
  verified: boolean;
  createdAt: string;
  hostelName: string;
  hostelSlug: string;
  city: string;
  authorName: string;
}

export interface AdminReviewsPage {
  data: AdminReview[];
  total: number;
  page: number;
  hasMore: boolean;
}

export function parseAdminReviewsPage(payload: unknown): AdminReviewsPage | null {
  if (typeof payload !== "object" || payload === null) return null;
  const p = payload as Record<string, unknown>;
  if (
    !Array.isArray(p.data) ||
    typeof p.total !== "number" ||
    typeof p.page !== "number" ||
    typeof p.hasMore !== "boolean"
  ) {
    return null;
  }
  const data: AdminReview[] = [];
  for (const raw of p.data) {
    if (typeof raw !== "object" || raw === null) return null;
    const r = raw as Record<string, unknown>;
    if (
      typeof r.id !== "string" ||
      typeof r.rating !== "number" ||
      typeof r.comment !== "string" ||
      typeof r.verified !== "boolean" ||
      typeof r.createdAt !== "string" ||
      typeof r.hostelName !== "string" ||
      typeof r.hostelSlug !== "string" ||
      typeof r.authorName !== "string"
    ) {
      return null;
    }
    data.push({
      id: r.id,
      rating: r.rating,
      title: typeof r.title === "string" ? r.title : null,
      comment: r.comment,
      ownerReply: typeof r.ownerReply === "string" ? r.ownerReply : null,
      verified: r.verified,
      createdAt: r.createdAt,
      hostelName: r.hostelName,
      hostelSlug: r.hostelSlug,
      city: typeof r.city === "string" ? r.city : "",
      authorName: r.authorName,
    });
  }
  return { data, total: p.total, page: p.page, hasMore: p.hasMore };
}

export async function fetchAdminReviews(
  filter: AdminReviewFilter,
  search: string,
  page: number,
  signal?: AbortSignal,
): Promise<AdminReviewsPage> {
  const params = new URLSearchParams({ filter, page: String(page), limit: "20" });
  if (search) params.set("search", search);
  const response = await fetch(`/api/admin/reviews?${params.toString()}`, { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load reviews."));
  const parsed = parseAdminReviewsPage(payload);
  if (!parsed) throw new Error("Could not load reviews.");
  return parsed;
}

export async function deleteReview(id: string, reason: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (response.ok) return null;
    const payload: unknown = await response.json().catch(() => null);
    return readAdminError(payload, "Could not remove this review.");
  } catch {
    return "Could not reach the server. Check your connection and try again.";
  }
}

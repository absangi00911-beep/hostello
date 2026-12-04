import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminReviewsContent, type AdminReviewsContentProps } from "./AdminReviewsPage";
import { parseAdminReviewsPage, type AdminReview } from "./adminReviews";

const review: AdminReview = {
  id: "r1", rating: 1, title: "Awful", comment: "Dirty rooms and rude staff.", ownerReply: "We are sorry.",
  verified: true, createdAt: "2026-12-01T10:00:00.000Z", hostelName: "Green Hostel", hostelSlug: "green-hostel",
  city: "Lahore", authorName: "Ayesha",
};
const base: AdminReviewsContentProps = {
  filter: "all", searchInput: "", reviews: [review], total: 1, hasMore: false, isLoading: false,
  isLoadingMore: false, loadError: null, moreError: null, notice: null, onFilterChange: vi.fn(),
  onSearchInputChange: vi.fn(), onSearch: vi.fn(), onRetry: vi.fn(), onLoadMore: vi.fn(),
  onDelete: vi.fn(async () => null),
};
const render = (o: Partial<AdminReviewsContentProps> = {}) =>
  renderToStaticMarkup(<AdminReviewsContent {...base} {...o} />);

describe("AdminReviewsContent", () => {
  it("shows the review, who wrote it, the hostel and the owner reply", () => {
    const markup = render();
    expect(markup).toContain("Dirty rooms and rude staff.");
    expect(markup).toContain("Ayesha");
    expect(markup).toContain("Green Hostel");
    expect(markup).toContain("We are sorry.");
    expect(markup).toContain("1 out of 5 stars");
    expect(markup).toContain("Remove review by Ayesha");
  });

  it("never shows removal confirmation until asked", () => {
    expect(render()).not.toContain("Yes, remove it");
  });

  it("truncates very long reviews behind a toggle", () => {
    const markup = render({ reviews: [{ ...review, comment: "word ".repeat(200) }] });
    expect(markup).toContain("Show full review");
  });

  it("shows loading, error, empty and notice states", () => {
    expect(render({ isLoading: true, reviews: [] })).toContain("Loading reviews...");
    expect(render({ loadError: "Forbidden", reviews: [] })).toContain("Try again");
    expect(render({ reviews: [], total: 0 })).toContain("No reviews match.");
    expect(render({ notice: "Removed the review." })).toContain("Removed the review.");
  });
});

describe("parseAdminReviewsPage", () => {
  it("rejects malformed rows and accepts a valid page", () => {
    expect(parseAdminReviewsPage({ data: [{ id: "r" }], total: 1, page: 1, hasMore: false })).toBeNull();
    expect(parseAdminReviewsPage({ data: [review], total: 1, page: 1, hasMore: false })?.data).toHaveLength(1);
  });
});

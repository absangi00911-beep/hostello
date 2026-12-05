import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BookingReviewForm } from "./BookingReviewForm";
import { ReviewsPageContent } from "./ReviewsPage";
import {
  parseStudentReviews,
  staysAwaitingReview,
  type StudentBooking,
  type StudentReview,
} from "./student-data";

function review(overrides: Partial<StudentReview> = {}): StudentReview {
  return {
    id: "review-1",
    rating: 4,
    title: "Quiet and clean",
    comment: "Good study environment and friendly staff.",
    cleanliness: 5,
    location: 0,
    value: 3,
    safety: 0,
    ownerReply: null,
    createdAt: "2026-10-01T10:00:00.000Z",
    hostel: { id: "hostel-1", name: "Gulberg Student Stay", slug: "gulberg", city: "Lahore" },
    ...overrides,
  };
}

function stay(slug: string, status: StudentBooking["status"] = "COMPLETED", id = `b-${slug}`): StudentBooking {
  return {
    id,
    checkIn: "2026-06-01T00:00:00.000Z",
    checkOut: "2026-09-01T00:00:00.000Z",
    status,
    paymentStatus: "PAID",
    months: 3,
    guests: 1,
    total: 45_000,
    hostel: { name: `${slug} hostel`, slug, coverImage: null, city: "Lahore" },
  };
}

function render(props: Partial<Parameters<typeof ReviewsPageContent>[0]> = {}) {
  return renderToStaticMarkup(
    <ReviewsPageContent
      awaiting={[]}
      busyId={null}
      error={null}
      isLoading={false}
      notice={null}
      onDelete={() => {}}
      onEdited={() => {}}
      onRetry={() => {}}
      reviews={[]}
      {...props}
    />,
  );
}

describe("ReviewsPageContent", () => {
  it("explains the empty state", () => {
    const markup = render();

    expect(markup).toContain("No reviews yet");
    expect(markup).not.toContain("Waiting for your review");
  });

  it("shows each review with rating, details, reply and actions", () => {
    const markup = render({
      reviews: [review({ ownerReply: "Thanks for staying with us!" })],
    });

    expect(markup).toContain("Gulberg Student Stay");
    expect(markup).toContain('aria-label="4 out of 5"');
    expect(markup).toContain("Quiet and clean");
    expect(markup).toContain("Cleanliness 5/5");
    expect(markup).toContain("Value 3/5");
    expect(markup).not.toContain("Location 0/5");
    expect(markup).toContain("Reply from the owner");
    expect(markup).toContain("Thanks for staying with us!");
    expect(markup).toContain(">Edit<");
    expect(markup).toContain(">Delete<");
    expect(markup).not.toContain(">Delete review<");
  });

  it("lists completed stays that still need a review", () => {
    const markup = render({ awaiting: [stay("johar")] });

    expect(markup).toContain("Waiting for your review");
    expect(markup).toContain("johar hostel");
    expect(markup).toContain('href="/bookings/b-johar"');
    expect(markup).toContain("Write a review");
  });

  it("shows a retry when loading failed", () => {
    const markup = render({ error: "We couldn’t load your reviews." });

    expect(markup).toContain("We couldn’t load your reviews.");
    expect(markup).not.toContain("No reviews yet");
  });
});

describe("review data helpers", () => {
  it("only asks for reviews on completed stays that have none, once per hostel", () => {
    const awaiting = staysAwaitingReview(
      [
        stay("gulberg"),
        stay("johar"),
        stay("johar", "COMPLETED", "b-johar-2"),
        stay("model-town", "CONFIRMED"),
        stay("saddar", "CANCELLED"),
      ],
      [review()],
    );

    expect(awaiting.map((booking) => booking.id)).toEqual(["b-johar"]);
  });

  it("parses the API list and rejects malformed rows", () => {
    expect(parseStudentReviews({ data: [review()] })).toHaveLength(1);
    expect(parseStudentReviews({ data: [{ id: "x" }] })).toBeNull();
    expect(parseStudentReviews({})).toBeNull();
  });
});

describe("BookingReviewForm editing", () => {
  const initial = {
    rating: 4,
    title: "Quiet and clean",
    comment: "Good study environment and friendly staff.",
    cleanliness: 5,
    location: 0,
    value: 3,
    safety: 0,
  };

  it("pre-fills the form and offers Save and Cancel when editing", () => {
    const markup = renderToStaticMarkup(
      <BookingReviewForm
        hostelId="hostel-1"
        hostelName="Gulberg Student Stay"
        initial={initial}
        onCancel={() => {}}
        onSaved={() => {}}
      />,
    );

    expect(markup).toContain("Edit your review of Gulberg Student Stay");
    expect(markup).toContain("Good study environment and friendly staff.");
    expect(markup).toContain('value="Quiet and clean"');
    expect(markup).toContain("Save changes");
    expect(markup).toContain(">Cancel<");
  });

  it("stays a plain new-review form without initial values", () => {
    const markup = renderToStaticMarkup(
      <BookingReviewForm hostelId="hostel-1" hostelName="Gulberg Student Stay" />,
    );

    expect(markup).toContain("Review your stay");
    expect(markup).toContain("Submit review");
    expect(markup).not.toContain(">Cancel<");
  });
});

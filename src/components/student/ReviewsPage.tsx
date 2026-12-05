"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Star } from "@/components/icons/HostelloIcons";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import { BookingReviewForm } from "./BookingReviewForm";
import {
  Card,
  CardHeader,
  EmptyPanel,
  Notice,
  SectionError,
  cardBodyClassName,
  formatDate,
  formatDateRange,
} from "./kit";
import {
  parseBookingsPage,
  parseStudentReviews,
  readApiError,
  staysAwaitingReview,
  type StudentBooking,
  type StudentReview,
} from "./student-data";

const smallButton = `${buttonClassName("secondary")} min-h-11 px-4`;

function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value} out of 5`} className="inline-flex items-center gap-0.5 text-warn-ink" role="img">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          aria-hidden="true"
          className={n <= value ? "" : "opacity-25"}
          key={n}
          size={16}
        />
      ))}
    </span>
  );
}

const subRatingLabels: [keyof Pick<StudentReview, "cleanliness" | "location" | "value" | "safety">, string][] = [
  ["cleanliness", "Cleanliness"],
  ["location", "Location"],
  ["value", "Value"],
  ["safety", "Safety"],
];

function ReviewItem({
  busy,
  onDelete,
  onEdited,
  review,
}: {
  busy: boolean;
  onDelete: (review: StudentReview) => void;
  onEdited: () => void;
  review: StudentReview;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (editing) {
    return (
      <li className="border-0 border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
        <BookingReviewForm
          hostelId={review.hostel.id}
          hostelName={review.hostel.name}
          initial={{
            rating: review.rating,
            title: review.title,
            comment: review.comment,
            cleanliness: review.cleanliness,
            location: review.location,
            value: review.value,
            safety: review.safety,
          }}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            onEdited();
          }}
        />
      </li>
    );
  }

  const rated = subRatingLabels.filter(([key]) => review[key] > 0);

  return (
    <li className="grid gap-3 border-0 border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <Link
            className="text-body font-semibold text-ink no-underline hover:underline"
            href={`/hostels/${review.hostel.slug}`}
          >
            {review.hostel.name}
          </Link>
          <p className="m-0 text-label text-muted">
            {review.hostel.city ? `${review.hostel.city} · ` : ""}
            Reviewed {formatDate(review.createdAt)}
          </p>
        </div>
        <Stars value={review.rating} />
      </div>

      {review.title ? <p className="m-0 text-body font-semibold text-ink">{review.title}</p> : null}
      <p className="m-0 whitespace-pre-line break-words text-body text-ink">{review.comment}</p>

      {rated.length > 0 ? (
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-label text-muted">
          {rated.map(([key, label]) => (
            <span key={key}>
              {label} {review[key]}/5
            </span>
          ))}
        </p>
      ) : null}

      {review.ownerReply ? (
        <div className="rounded-lg bg-surface-muted p-3">
          <p className="m-0 text-meta font-semibold text-muted">Reply from the owner</p>
          <p className="m-0 mt-1 whitespace-pre-line break-words text-label text-ink">{review.ownerReply}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button className={smallButton} disabled={busy} onClick={() => setEditing(true)} type="button">
          Edit
        </button>
        {confirming ? (
          <>
            <button
              className={`${buttonClassName("danger")} min-h-11 px-4`}
              disabled={busy}
              onClick={() => onDelete(review)}
              type="button"
            >
              Delete review
            </button>
            <button className={smallButton} onClick={() => setConfirming(false)} type="button">
              Keep it
            </button>
          </>
        ) : (
          <button
            className="min-h-11 rounded-lg border-0 bg-transparent px-2 text-label font-semibold text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            disabled={busy}
            onClick={() => setConfirming(true)}
            type="button"
          >
            Delete
          </button>
        )}
      </div>
    </li>
  );
}

export function ReviewsPageContent({
  awaiting,
  busyId,
  error,
  isLoading,
  notice,
  onDelete,
  onEdited,
  onRetry,
  reviews,
}: {
  awaiting: StudentBooking[];
  busyId: string | null;
  error: string | null;
  isLoading: boolean;
  notice: string | null;
  onDelete: (review: StudentReview) => void;
  onEdited: () => void;
  onRetry: () => void;
  reviews: StudentReview[];
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5">
      {notice ? <Notice>{notice}</Notice> : null}

      {isLoading || error || awaiting.length === 0 ? null : (
        <Card aria-labelledby="awaiting-review">
          <CardHeader id="awaiting-review" title="Waiting for your review" />
          <ul className="m-0 list-none p-0">
            {awaiting.map((booking) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 border-0 border-t border-line px-4 py-3 first:border-t-0 sm:px-5"
                key={booking.id}
              >
                <div className="min-w-0">
                  <p className="m-0 text-body font-semibold text-ink">{booking.hostel.name}</p>
                  <p className="m-0 text-label text-muted">
                    Stayed {formatDateRange(booking.checkIn, booking.checkOut)}
                  </p>
                </div>
                <Link
                  className={`${buttonClassName("primary")} min-h-11 px-4 no-underline`}
                  href={`/bookings/${encodeURIComponent(booking.id)}`}
                >
                  Write a review
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card aria-labelledby="your-reviews">
        <CardHeader id="your-reviews" title="Your reviews" />
        {isLoading ? (
          <p className={`${cardBodyClassName} m-0 text-label text-muted`} role="status">
            Loading your reviews…
          </p>
        ) : error ? (
          <div className={cardBodyClassName}>
            <SectionError message={error} onRetry={onRetry} />
          </div>
        ) : reviews.length === 0 ? (
          <div className={cardBodyClassName}>
            <EmptyPanel
              body="After a stay is completed you can review it here. Honest reviews help other students pick a hostel."
              icon={Star}
              title="No reviews yet"
            />
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {reviews.map((review) => (
              <ReviewItem
                busy={busyId === review.id}
                key={review.id}
                onDelete={onDelete}
                onEdited={onEdited}
                review={review}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<StudentReview[]>([]);
  const [bookings, setBookings] = useState<StudentBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fail = "We couldn’t load your reviews.";

    Promise.all([
      fetch("/api/profile/reviews?page=1&limit=50", { signal: controller.signal }),
      fetch("/api/bookings?page=1&limit=50&status=COMPLETED", { signal: controller.signal }),
    ])
      .then(async ([reviewsResponse, bookingsResponse]) => {
        const reviewsPayload: unknown = await reviewsResponse.json().catch(() => null);
        if (!reviewsResponse.ok) throw new Error(readApiError(reviewsPayload) ?? fail);
        const parsedReviews = parseStudentReviews(reviewsPayload);
        if (!parsedReviews) throw new Error(fail);

        // Past stays only add the "waiting for your review" list; reviews still show without them.
        const bookingsPayload: unknown = await bookingsResponse.json().catch(() => null);
        const parsedBookings = bookingsResponse.ok ? parseBookingsPage(bookingsPayload) : null;

        if (controller.signal.aborted) return;
        setReviews(parsedReviews);
        setBookings(parsedBookings?.data ?? []);
        setError(null);
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(describeRequestError(cause, fail));
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  const reload = useCallback(() => {
    setIsLoading(true);
    setAttempt((count) => count + 1);
  }, []);

  async function handleDelete(review: StudentReview) {
    setBusyId(review.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/reviews/${encodeURIComponent(review.id)}`, { method: "DELETE" });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        setNotice(readApiError(payload) ?? "Could not delete that review.");
        return;
      }
      setReviews((current) => current.filter((item) => item.id !== review.id));
      setNotice("Review deleted. You can write a new one from the Waiting for your review list.");
    } catch (cause) {
      setNotice(describeRequestError(cause, "Could not delete that review."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ReviewsPageContent
      awaiting={staysAwaitingReview(bookings, reviews)}
      busyId={busyId}
      error={error}
      isLoading={isLoading}
      notice={notice}
      onDelete={(review) => void handleDelete(review)}
      onEdited={() => {
        setNotice("Review updated.");
        reload();
      }}
      onRetry={reload}
      reviews={reviews}
    />
  );
}

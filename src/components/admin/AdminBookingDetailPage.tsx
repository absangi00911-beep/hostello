"use client";

import { StatusBadge, toneForBookingStatus, toneForPaymentStatus } from "@/components/ui/StatusBadge";
import { useEffect, useState } from "react";
import { readAdminError } from "./adminListings";
import { adminBookingStatusLabel, parseAdminBooking, type AdminBooking } from "./adminBookings";
import { describeRequestError } from "@/lib/request-errors";
import {
  AdminErrorPanel,
  AdminFact,
  AdminLoading,
  AdminPage,
  AdminPanel,
} from "./AdminPage";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export interface AdminBookingDetailContentProps {
  booking: AdminBooking | null;
  isLoading: boolean;
  loadError: string | null;
  onRetry: () => void;
}

export function AdminBookingDetailContent({
  booking,
  isLoading,
  loadError,
  onRetry,
}: AdminBookingDetailContentProps) {
  return (
    <AdminPage
      back={{ href: "/admin/bookings", label: "Back to bookings" }}
      title="Booking detail"
    >
      {isLoading ? (
        <AdminLoading message="Loading booking..." />
      ) : loadError ? (
        <AdminErrorPanel message={loadError} onRetry={onRetry} />
      ) : booking ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <AdminPanel title={booking.hostel.name}>
            <dl className="m-0 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <AdminFact label="Booking status">
                <StatusBadge
                  status={booking.status.toLowerCase()}
                  tone={toneForBookingStatus(booking.status)}
                >
                  {adminBookingStatusLabel(booking.status)}
                </StatusBadge>
              </AdminFact>
              <AdminFact label="Payment status">
                <StatusBadge tone={toneForPaymentStatus(booking.paymentStatus)}>
                  {adminBookingStatusLabel(booking.paymentStatus)}
                </StatusBadge>
              </AdminFact>
              <AdminFact label="Stay">
                {dateFormatter.format(new Date(booking.checkIn))} to{" "}
                {dateFormatter.format(new Date(booking.checkOut))}
              </AdminFact>
              <AdminFact label="Guests">{booking.guests}</AdminFact>
              <AdminFact label="Total">
                <span className="text-body font-bold tabular-nums">
                  {currencyFormatter.format(booking.total)}
                </span>
              </AdminFact>
              <AdminFact label="Room reference">
                <span className="font-mono text-meta">{booking.roomId ?? "No room assigned"}</span>
              </AdminFact>
              {booking.hostel.city ? (
                <AdminFact label="City">{booking.hostel.city}</AdminFact>
              ) : null}
            </dl>
          </AdminPanel>
          <AdminPanel title="Actions">
            <p className="m-0 text-label text-muted">
              No admin action is available on this screen. This endpoint does not
              expose a booking audit history.
            </p>
          </AdminPanel>
        </div>
      ) : (
        <p className="m-0 text-muted" role="status">
          Booking details are unavailable.
        </p>
      )}
    </AdminPage>
  );
}

export function AdminBookingDetailPage({ id }: { id: string }) {
  const [booking, setBooking] = useState<AdminBooking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    fetch(`/api/bookings/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(readAdminError(payload, "Could not load this booking."));
        }
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("data" in payload)
        ) {
          throw new Error("Could not load this booking.");
        }
        const parsed = parseAdminBooking(payload.data);
        if (!parsed) throw new Error("Could not load this booking.");
        setBooking(parsed);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load this booking."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [id, retryCount]);

  return (
    <AdminBookingDetailContent
      booking={booking}
      isLoading={isLoading}
      loadError={loadError}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  );
}

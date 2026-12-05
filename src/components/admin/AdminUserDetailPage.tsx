"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusBadge, toneForBookingStatus, toneForPaymentStatus } from "@/components/ui/StatusBadge";
import { describeRequestError } from "@/lib/request-errors";
import {
  AccountActions,
  Flags,
  type RevokeAction,
  type SuspensionAction,
} from "./AdminUsersPage";
import { AdminEmpty, AdminErrorPanel, AdminFact, AdminLoading, AdminPage, AdminPanel } from "./AdminPage";
import { adminAuditActionLabel } from "./adminAudit";
import { adminBookingStatusLabel } from "./adminBookings";
import {
  fetchAdminUserDetail,
  listingStatusLabel,
  toListUser,
  verificationLabel,
  type AdminUserDetail,
} from "./adminUserDetail";
import { deletionBlockInfo } from "./adminFollowUps";
import { revokeUserSessions, setUserSuspension } from "./adminUsers";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});
const dateTimeFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});
const currencyFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

/** One frame for every state, so the way back to the list is always there. */
function UserFrame({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AdminPage back={{ href: "/admin/users", label: "Back to users" }} description={description} title={title}>
      {children}
    </AdminPage>
  );
}

const rowClass = "grid gap-1 px-4 py-3 md:px-5";

function Banner({ tone, children }: { tone: "danger" | "warning"; children: React.ReactNode }) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-label ${
        tone === "danger" ? "border-danger/30 bg-warn-soft text-danger" : "border-line bg-surface-muted text-ink"
      }`}
      role="status"
    >
      {children}
    </div>
  );
}

export interface AdminUserDetailContentProps {
  user: AdminUserDetail | null;
  isLoading: boolean;
  loadError: string | null;
  onRetry: () => void;
  onRevoke: RevokeAction;
  onSuspension: SuspensionAction;
}

export function AdminUserDetailContent({
  user,
  isLoading,
  loadError,
  onRetry,
  onRevoke,
  onSuspension,
}: AdminUserDetailContentProps) {
  if (isLoading) {
    return (
      <UserFrame title="User">
        <AdminLoading message="Loading user..." />
      </UserFrame>
    );
  }
  if (loadError || !user) {
    return (
      <UserFrame title="User">
        <AdminErrorPanel message={loadError ?? "Could not load this user."} onRetry={onRetry} />
      </UserFrame>
    );
  }

  const listUser = toListUser(user);
  const block = user.deletionJob?.status === "BLOCKED" ? deletionBlockInfo(user.deletionJob.reason) : null;

  return (
    <UserFrame
      description={
        <>
          <span className="break-all">{user.email}</span>
        </>
      }
      title={user.name}
    >
      <Flags user={listUser} />

      {user.suspended ? (
        <Banner tone="danger">
          Suspended{user.suspendedAt ? ` on ${dateFormatter.format(new Date(user.suspendedAt))}` : ""}
          {user.suspendedByName ? ` by ${user.suspendedByName}` : ""}.
          {user.suspendedReason ? ` Reason: ${user.suspendedReason}` : ""}
        </Banner>
      ) : null}
      {user.deletionJob ? (
        <Banner tone="warning">
          Asked to delete this account on {dateFormatter.format(new Date(user.deletionJob.requestedAt))}.{" "}
          {block ? `Blocked: ${block.label}` : user.deletionJob.status === "COMPLETED" ? "Deletion finished." : "The system is processing it."}
        </Banner>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-5 xl:order-1">
          <AdminPanel title="Account">
            <dl className="m-0 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <AdminFact label="Role">{user.role === "OWNER" ? "Owner" : user.role === "ADMIN" ? "Admin" : "Student"}</AdminFact>
              <AdminFact label="Joined">{dateFormatter.format(new Date(user.createdAt))}</AdminFact>
              <AdminFact label="Email">{user.emailVerified ? "Verified" : "Not verified"}</AdminFact>
              {user.role === "STUDENT" ? (
                <AdminFact label="Student verification">{verificationLabel(user.verificationStatus)}</AdminFact>
              ) : null}
              {user.city ? <AdminFact label="City">{user.city}</AdminFact> : null}
              <AdminFact label="Activity">
                {user.counts.bookings} {user.counts.bookings === 1 ? "booking" : "bookings"} ·{" "}
                {user.counts.hostels} {user.counts.hostels === 1 ? "listing" : "listings"} ·{" "}
                {user.counts.reviews} {user.counts.reviews === 1 ? "review" : "reviews"}
              </AdminFact>
            </dl>
          </AdminPanel>

          {user.role === "OWNER" || user.counts.hostels > 0 ? (
            <AdminPanel flush title={`Listings (${user.counts.hostels})`}>
              {user.hostels.length === 0 ? (
                <div className="p-4 md:p-5"><AdminEmpty title="No listings." /></div>
              ) : (
                <ul className="m-0 list-none divide-y divide-line p-0">
                  {user.hostels.map((hostel) => (
                    <li className={`${rowClass} sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center`} key={hostel.id}>
                      <div className="min-w-0">
                        <p className="m-0 text-body font-semibold text-ink">{hostel.name}</p>
                        {hostel.city ? <p className="m-0 text-label text-muted">{hostel.city}</p> : null}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge tone={hostel.status === "ACTIVE" ? "info" : hostel.status === "SUSPENDED" ? "danger" : "neutral"}>
                          {listingStatusLabel(hostel.status)}
                        </StatusBadge>
                        {hostel.featured ? <StatusBadge tone="warning">Featured</StatusBadge> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AdminPanel>
          ) : null}

          {user.role !== "OWNER" || user.counts.bookings > 0 ? (
            <AdminPanel flush title={`Recent bookings (${user.counts.bookings})`}>
              {user.bookings.length === 0 ? (
                <div className="p-4 md:p-5"><AdminEmpty title="No bookings." /></div>
              ) : (
                <ul className="m-0 list-none divide-y divide-line p-0">
                  {user.bookings.map((booking) => (
                    <li className={rowClass} key={booking.id}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="m-0 min-w-0 text-body font-semibold text-ink">{booking.hostelName}</p>
                        <p className="m-0 flex-none text-body font-bold tabular-nums text-ink">
                          {currencyFormatter.format(booking.total)}
                        </p>
                      </div>
                      <p className="m-0 text-label text-muted">
                        {dateFormatter.format(new Date(booking.checkIn))} – {dateFormatter.format(new Date(booking.checkOut))}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={booking.status.toLowerCase()} tone={toneForBookingStatus(booking.status)}>
                          {adminBookingStatusLabel(booking.status)}
                        </StatusBadge>
                        <StatusBadge tone={toneForPaymentStatus(booking.paymentStatus)}>
                          {adminBookingStatusLabel(booking.paymentStatus)}
                        </StatusBadge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AdminPanel>
          ) : null}

          <AdminPanel flush title="Admin history">
            {user.history.length === 0 ? (
              <div className="p-4 md:p-5"><AdminEmpty hint="Suspensions, restores, sign-outs and verification decisions appear here." title="No admin actions yet." /></div>
            ) : (
              <ul className="m-0 list-none divide-y divide-line p-0">
                {user.history.map((event) => (
                  <li className={rowClass} key={event.id}>
                    <p className="m-0 text-body font-semibold text-ink">{adminAuditActionLabel(event.action)}</p>
                    <p className="m-0 text-label text-muted">
                      {event.actorName ?? "A former admin"} · {dateTimeFormatter.format(new Date(event.createdAt))}
                    </p>
                    {event.detail ? <p className="m-0 text-label text-ink">Reason: {event.detail}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>
        </div>

        <AdminPanel className="xl:order-2" title="Actions">
          <AccountActions onRevoke={onRevoke} onSuspension={onSuspension} user={listUser} />
          {user.role === "ADMIN" ? (
            <p className="m-0 text-label text-muted">Admin accounts cannot be suspended or signed out from here.</p>
          ) : null}
        </AdminPanel>
      </div>
    </UserFrame>
  );
}

export function AdminUserDetailPage({ userId }: { userId: string }) {
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  // After the first load, reloads refresh quietly so the controls keep their place.
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    if (!hasLoaded) setIsLoading(true);
    setLoadError(null);
    fetchAdminUserDetail(userId, controller.signal)
      .then((detail) => {
        setUser(detail);
        setHasLoaded(true);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load this user."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
    // hasLoaded is read once per run on purpose; it must not retrigger the fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return (
    <AdminUserDetailContent
      isLoading={isLoading}
      loadError={loadError}
      onRetry={reload}
      onRevoke={async (target) => {
        const failure = await revokeUserSessions(target.id);
        if (!failure) reload();
        return failure;
      }}
      onSuspension={async (target, change) => {
        const failure = await setUserSuspension(target.id, change);
        if (!failure) reload();
        return failure;
      }}
      user={user}
    />
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { FallbackImage } from "@/components/FallbackImage";
import {
  Bell,
  BellRing,
  Calendar,
  ChevronRight,
  Clock,
  Heart,
  type HostelloIcon,
  Mail,
  Message,
  Money,
  Star,
  Receipt,
  Settings,
  ShieldCheck,
} from "@/components/icons/HostelloIcons";
import { StatusBadge, bookingStatusTone, paymentStatusTone } from "@/components/ui/StatusBadge";
import { unpaidHoldNote } from "@/lib/payment-window";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { Skeleton } from "@/components/ui/Skeleton";
import { hostelCardImageClassName } from "@/components/hostel-card-styles";
import {
  Avatar,
  Card,
  CardHeader,
  EmptyPanel,
  ProgressSteps,
  SectionError,
  StatTile,
  cardBodyClassName,
  formatDateRange,
  formatMonthYear,
  formatPkr,
  formatRelativeTime,
  formatShortDate,
  pluralize,
  type ProgressStep,
} from "./kit";
import {
  buildAttentionItems,
  pickNextStay,
  type AttentionIcon,
  type AttentionItem,
} from "./dashboard-model";
import { SavedHostelCard } from "./SavedHostelCard";
import {
  bookingStatuses,
  describeTripTiming,
  needsPayment,
  type FavoritesPage,
  type NotificationsPreview,
  parseAlertsSummary,
  parseBookingsPage,
  parseFavoritesPage,
  parseNotificationsPreview,
  parseProfile,
  parseUnreadConversations,
  tripPhase,
  type StudentBooking,
  type StudentProfile,
} from "./student-data";
import { useApiResource, type ApiResource, type ResourceState } from "./use-api-resource";

const linkAction =
  "inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-label font-semibold text-brand-dark no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const attentionIcons: Record<AttentionIcon, HostelloIcon> = {
  payment: Receipt,
  waiting: Clock,
  verify: ShieldCheck,
  message: Message,
  alert: BellRing,
  mail: Mail,
};

function readyData<T>(state: ResourceState<T>): T | null {
  return state.status === "ready" ? state.data : null;
}

/* ------------------------------------------------------------- attention */

function AttentionRow({ item }: { item: AttentionItem }) {
  const Icon = attentionIcons[item.icon];
  return (
    <li>
      <Link
        className="flex min-h-16 items-center gap-3 px-4 py-3 no-underline transition-colors hover:bg-surface-muted motion-reduce:transition-none focus-visible:outline-2! focus-visible:outline-offset-[-2px]! focus-visible:outline-brand! sm:px-5"
        href={item.href}
      >
        <span
          aria-hidden="true"
          className={`grid size-10 flex-none place-items-center rounded-full ${
            item.tone === "warning" ? "bg-warn-soft text-warn-ink" : "bg-brand-soft text-brand-dark"
          }`}
        >
          <Icon size={19} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body leading-snug font-semibold text-ink">{item.title}</span>
          <span className="line-clamp-2 block text-label text-muted">{item.detail}</span>
        </span>
        <ChevronRight aria-hidden="true" className="flex-none text-muted" size={18} />
      </Link>
    </li>
  );
}

function AttentionCard({
  className,
  items,
  settled,
}: {
  className?: string;
  items: AttentionItem[];
  /** True once every source that feeds the list has answered successfully. */
  settled: boolean;
  loading?: boolean;
}) {
  if (items.length === 0 && !settled) {
    return (
      <Card aria-label="Needs your attention" className={`p-4 sm:p-5 ${className ?? ""}`}>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-12 w-full" />
      </Card>
    );
  }

  return (
    <Card aria-labelledby="attention-title" className={`overflow-hidden ${className ?? ""}`}>
      <CardHeader
        description={
          items.length > 0 ? "Quick things that keep your stay on track." : undefined
        }
        id="attention-title"
        title={items.length > 0 ? "Needs your attention" : "You're all caught up"}
      />
      {items.length > 0 ? (
        <ul className="m-0 mt-2 list-none divide-y divide-line border-t border-line p-0">
          {items.slice(0, 4).map((item) => (
            <AttentionRow item={item} key={item.id} />
          ))}
        </ul>
      ) : (
        <div className={cardBodyClassName}>
          <p className="m-0 text-label text-muted">
            No payments due, no unanswered messages. Browse hostels whenever you are ready.
          </p>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------- next stay */

function NextStay({
  booking,
  className,
  now,
}: {
  booking: StudentBooking;
  className?: string;
  now: number;
}) {
  const timing = describeTripTiming(booking, now);
  const phase = tripPhase(booking, now);
  const href = `/bookings/${encodeURIComponent(booking.id)}`;
  const due = needsPayment(booking);
  const holdNote = unpaidHoldNote(booking.status, booking.paymentStatus ?? "");

  return (
    <Card aria-labelledby="next-stay-title" className={`overflow-hidden ${className ?? ""}`}>
      <div className="grid sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <div className="relative aspect-[16/9] bg-brand-soft sm:aspect-auto sm:min-h-[13rem]">
          <FallbackImage
            alt=""
            className={hostelCardImageClassName}
            fallback={<span className="flex size-full bg-brand-soft" />}
            fill
            sizes="(max-width: 640px) 100vw, 240px"
            src={booking.hostel.coverImage}
          />
          <span className="absolute top-3 left-3 grid min-w-12 justify-items-center rounded-lg bg-surface px-2 py-1 text-center leading-none shadow-[0_1px_2px_rgb(15_23_42/0.18)]">
            <span className="text-meta font-semibold tracking-[0.04em] text-muted uppercase">
              {formatShortDate(booking.checkIn).split(" ")[1]}
            </span>
            <span className="text-title font-bold tabular-nums text-ink">
              {formatShortDate(booking.checkIn).split(" ")[0]}
            </span>
          </span>
        </div>
        <div className="flex min-w-0 flex-col p-4 sm:p-5">
          <p className="m-0 text-label font-semibold text-brand-dark">
            {phase === "current" ? "Your stay" : phase === "pending" ? "Your request" : "Your next stay"}
            {timing ? <span className="font-normal text-muted"> · {timing}</span> : null}
          </p>
          <h2 className="m-0 mt-1 text-title font-semibold text-ink" id="next-stay-title">
            <Link
              className="text-inherit no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              href={href}
            >
              {booking.hostel.name}
            </Link>
          </h2>
          <p className="m-0 mt-0.5 text-label text-muted">
            {booking.hostel.city} · {formatDateRange(booking.checkIn, booking.checkOut)}
          </p>
          {due && holdNote ? (
            <p className="m-0 mt-2 text-label leading-5 text-warn-ink">{holdNote}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge
              status={booking.status.toLowerCase()}
              tone={bookingStatusTone[booking.status]}
            >
              {bookingStatuses[booking.status]}
            </StatusBadge>
            {booking.paymentStatus ? (
              <StatusBadge tone={paymentStatusTone[booking.paymentStatus]}>
                {booking.paymentStatus === "PAID"
                  ? "Paid"
                  : booking.paymentStatus === "PENDING"
                    ? "Payment due"
                    : booking.paymentStatus === "FAILED"
                      ? "Payment failed"
                      : booking.paymentStatus === "REFUNDED"
                        ? "Refunded"
                        : "Partly refunded"}
              </StatusBadge>
            ) : null}
            {typeof booking.total === "number" ? (
              <span className="text-label font-semibold tabular-nums text-ink">
                {formatPkr(booking.total)}
              </span>
            ) : null}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-auto sm:pt-4">
            <Link className={buttonClassName(due ? "primary" : "secondary")} href={href}>
              {due ? "Pay now" : "View booking"}
            </Link>
            <Link
              className={buttonClassName("secondary")}
              href={`/hostels/${booking.hostel.slug}`}
            >
              Hostel page
            </Link>
            <Link
              className={buttonClassName("secondary")}
              href={`/hostels/${booking.hostel.slug}#hostel-host-title`}
            >
              Message host
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

function NextStayEmpty({ className }: { className?: string }) {
  return (
    <Card aria-labelledby="next-stay-title" className={className}>
      <h2 className="sr-only" id="next-stay-title">
        Your next stay
      </h2>
      <EmptyPanel
        actions={
          <Link className={buttonClassName("primary")} href="/search">
            Find a hostel
          </Link>
        }
        body="When you request a room, its dates, payment and host replies show up here."
        icon={Calendar}
        title="No stays planned yet"
      />
    </Card>
  );
}

/* ----------------------------------------------------------------- saved */

function SavedRail({
  className,
  state,
}: {
  className?: string;
  state: ApiResource<FavoritesPage>;
}) {
  const data = readyData(state);

  return (
    <Card aria-labelledby="saved-title" className={className}>
      <CardHeader
        action={
          data && data.total > 0 ? (
            <Link className={linkAction} href="/wishlists">
              View all {data.total}
              <ChevronRight aria-hidden="true" size={16} />
            </Link>
          ) : undefined
        }
        id="saved-title"
        title="Saved hostels"
      />
      <div className={cardBodyClassName}>
        {state.status === "loading" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((key) => (
              <Skeleton className={`aspect-[4/5] ${key === 2 ? "max-sm:hidden" : ""}`} key={key} />
            ))}
          </div>
        ) : state.status === "error" ? (
          <SectionError message={state.message} onRetry={state.reload} />
        ) : data && data.data.length === 0 ? (
          <EmptyPanel
            actions={
              <Link className={buttonClassName("secondary")} href="/search">
                Browse hostels
              </Link>
            }
            body="Tap the heart on any hostel to keep it here and compare later."
            icon={Heart}
            title="Nothing saved yet"
          />
        ) : data ? (
          <ul className="m-0 -mx-4 flex snap-x list-none gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden [&>li:nth-child(n+4)]:sm:hidden">
            {data.data.slice(0, 6).map((hostel) => (
              <li className="w-[68%] flex-none snap-start sm:w-auto" key={hostel.id}>
                <SavedHostelCard hostel={hostel} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------- activity */

function ActivityCard({
  className,
  now,
  state,
}: {
  className?: string;
  now: number;
  state: ApiResource<NotificationsPreview>;
}) {
  const data = readyData(state);

  return (
    <Card aria-labelledby="activity-title" className={className}>
      <CardHeader
        action={
          <Link className={linkAction} href="/notifications">
            See all
            <ChevronRight aria-hidden="true" size={16} />
          </Link>
        }
        id="activity-title"
        title="Recent activity"
      />
      <div className="px-2 pb-2 pt-2 sm:px-3">
        {state.status === "loading" ? (
          <div aria-hidden="true" className="grid gap-3 p-2">
            {[0, 1, 2].map((key) => (
              <Skeleton className="h-10 w-full" key={key} />
            ))}
          </div>
        ) : state.status === "error" ? (
          <div className="p-2">
            <SectionError message={state.message} onRetry={state.reload} />
          </div>
        ) : data && data.items.length === 0 ? (
          <p className="m-0 flex items-center gap-3 p-3 text-label text-muted">
            <Bell aria-hidden="true" size={18} />
            Nothing new. Updates about bookings and alerts land here.
          </p>
        ) : data ? (
          <ul className="m-0 list-none p-0">
            {data.items.map((item) => (
              <li key={item.id}>
                <Link
                  className="flex min-h-14 items-start gap-3 rounded-lg p-2.5 no-underline hover:bg-surface-muted focus-visible:outline-2! focus-visible:outline-offset-[-2px]! focus-visible:outline-brand!"
                  href="/notifications"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2 flex-none rounded-full ${item.read ? "bg-line-strong" : "bg-brand"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-label leading-5 font-semibold text-ink">
                      {item.read ? null : <span className="sr-only">Unread: </span>}
                      {item.title}
                    </span>
                    <span className="line-clamp-2 block text-label text-muted">{item.message}</span>
                    <span className="block text-meta text-muted">
                      {formatRelativeTime(item.createdAt, now)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}

/* ----------------------------------------------------------------- trust */

function buildTrustSteps(profile: StudentProfile): ProgressStep[] {
  const status = profile.verificationStatus ?? "NONE";
  const steps: ProgressStep[] = [
    { label: "Create your account", state: "done" },
    {
      label: "Confirm your email",
      hint: profile.emailVerified ? profile.email ?? undefined : "Log in with an email code to confirm it",
      state: profile.emailVerified ? "done" : "todo",
    },
    {
      label: "Verify your student ID",
      hint:
        status === "APPROVED"
          ? "You have the verified badge"
          : status === "PENDING"
            ? "In review. We'll notify you."
            : status === "REJECTED"
              ? "Last document wasn't accepted"
              : "Earns the verified badge hosts look for",
      state: status === "APPROVED" ? "done" : "todo",
      href: status === "APPROVED" || status === "PENDING" ? undefined : "/profile/verification",
      action: status === "REJECTED" ? "Send again" : "Start",
    },
  ];
  const firstOpen = steps.findIndex((step) => step.state !== "done");
  return steps.map((step, index) =>
    index === firstOpen ? { ...step, state: "current" as const } : step,
  );
}

function TrustCard({
  className,
  state,
}: {
  className?: string;
  state: ApiResource<StudentProfile>;
}) {
  const profile = readyData(state);

  return (
    <Card aria-labelledby="trust-title" className={className}>
      <CardHeader
        action={
          <Link className={linkAction} href="/profile">
            Edit
          </Link>
        }
        id="trust-title"
        title="Your profile"
      />
      <div className={cardBodyClassName}>
        {state.status === "loading" ? (
          <div aria-hidden="true" className="grid gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : state.status === "error" ? (
          <SectionError message={state.message} onRetry={state.reload} />
        ) : profile ? (
          <>
            <div className="flex items-center gap-3">
              <Avatar name={profile.name} size="md" src={profile.avatar} />
              <div className="min-w-0">
                <p className="m-0 truncate text-body font-semibold text-ink">{profile.name}</p>
                {profile.city ? (
                  <p className="m-0 truncate text-label text-muted">{profile.city}</p>
                ) : null}
                <p className="m-0 truncate text-meta text-muted">
                  Member since {formatMonthYear(profile.createdAt)}
                </p>
              </div>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <ProgressSteps steps={buildTrustSteps(profile)} />
            </div>
          </>
        ) : null}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ more */

const moreLinks: { href: string; label: string; hint: string; icon: HostelloIcon }[] = [
  { href: "/student/availability-alerts", label: "Availability alerts", hint: "Be told when a room opens up", icon: BellRing },
  { href: "/student/price-alerts", label: "Price alerts", hint: "Be told when a saved hostel gets cheaper", icon: Money },
  { href: "/student/reviews", label: "Reviews", hint: "Edit or delete what you have written", icon: Star },
  { href: "/notifications", label: "Notifications", hint: "Booking and alert updates", icon: Bell },
  { href: "/profile", label: "Settings", hint: "Profile, emails and sign out", icon: Settings },
];

/** The destinations the bottom tab bar has no room for. Hidden once the sidebar appears. */
function MoreLinks({ className }: { className?: string }) {
  return (
    <Card aria-label="More" as="section" className={`overflow-hidden min-[721px]:hidden ${className ?? ""}`}>
      <ul className="m-0 list-none divide-y divide-line p-0">
        {moreLinks.map(({ href, label, hint, icon: Icon }) => (
          <li key={href}>
            <Link
              className="flex min-h-16 items-center gap-3 px-4 py-3 no-underline hover:bg-surface-muted focus-visible:outline-2! focus-visible:outline-offset-[-2px]! focus-visible:outline-brand!"
              href={href}
            >
              <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-surface-muted text-ink">
                <Icon size={19} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-ink">{label}</span>
                <span className="block text-label text-muted">{hint}</span>
              </span>
              <ChevronRight aria-hidden="true" className="flex-none text-muted" size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ page */

export function StudentDashboard(): ReactNode {
  const profile = useApiResource("/api/profile", parseProfile, "Could not load your profile.");
  const bookings = useApiResource(
    "/api/bookings?page=1&limit=50",
    parseBookingsPage,
    "Could not load your trips.",
  );
  const favorites = useApiResource(
    "/api/favorites?page=1&limit=6",
    parseFavoritesPage,
    "Could not load your saved hostels.",
  );
  const notifications = useApiResource(
    "/api/notifications?page=1&limit=4",
    parseNotificationsPreview,
    "Could not load your notifications.",
  );
  const alerts = useApiResource(
    "/api/availability-alerts?page=1&limit=20",
    parseAlertsSummary,
    "Could not load your alerts.",
  );
  const unread = useApiResource(
    "/api/conversations?unread=true&limit=1",
    parseUnreadConversations,
    "Could not load your messages.",
  );

  // Fixed once per visit so every "in N days" on the page agrees.
  const [now] = useState(() => Date.now());

  const bookingList = readyData(bookings)?.data ?? null;
  const attention = useMemo(
    () =>
      buildAttentionItems(
        {
          profile: readyData(profile),
          bookings: bookingList,
          alerts: readyData(alerts),
          unread: readyData(unread),
        },
        now,
      ),
    [profile, bookingList, alerts, unread, now],
  );
  const settled =
    profile.status === "ready" &&
    bookings.status === "ready" &&
    alerts.status === "ready" &&
    unread.status === "ready";

  const nextStay = bookingList ? pickNextStay(bookingList, now) : null;
  const upcomingCount = bookingList
    ? bookingList.filter((booking) => ["current", "upcoming", "pending"].includes(tripPhase(booking, now))).length
    : null;
  const stat = (value: number | null | undefined, plus = false) =>
    value === null || value === undefined ? "–" : plus && value > 0 ? `${value}${plus ? "+" : ""}` : value;

  const alertsData = readyData(alerts);
  const unreadData = readyData(unread);
  const favoritesData = readyData(favorites);

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      <p className="sr-only" role="status">
        {settled ? "Overview loaded." : "Loading your overview…"}
      </p>

      <section
        aria-label="Your numbers"
        className="order-3 grid grid-cols-2 gap-3 lg:order-none lg:col-span-12 lg:grid-cols-4"
      >
        <StatTile
          hint={
            upcomingCount && bookingList
              ? bookingList.length > 0 && readyData(bookings)?.hasMore
                ? "At least this many"
                : undefined
              : "None planned"
          }
          href="/trips"
          icon={Calendar}
          label="Active trips"
          value={stat(upcomingCount, Boolean(readyData(bookings)?.hasMore) && Boolean(upcomingCount))}
        />
        <StatTile
          href="/wishlists"
          icon={Heart}
          label="Saved hostels"
          value={stat(favoritesData?.total)}
        />
        <StatTile
          hint={unreadData && unreadData.conversations > 0 ? "Need a reply" : undefined}
          href="/messages"
          icon={Message}
          label="Unread chats"
          value={stat(unreadData?.conversations)}
        />
        <StatTile
          hint={alertsData && alertsData.matched > 0 ? `${pluralize(alertsData.matched, "match", "matches")}` : undefined}
          href="/student/availability-alerts"
          icon={BellRing}
          label="Active alerts"
          value={stat(alertsData?.active)}
        />
      </section>

      <div className="contents lg:col-span-8 lg:grid lg:content-start lg:gap-5">
        <AttentionCard className="order-1 lg:order-none" items={attention} settled={settled} />
        {bookings.status === "loading" ? (
          <Card className="order-2 overflow-hidden lg:order-none">
            <Skeleton className="h-48 w-full rounded-none" />
          </Card>
        ) : bookings.status === "error" ? (
          <Card aria-labelledby="next-stay-title" className="order-2 p-4 sm:p-5 lg:order-none">
            <h2 className="m-0 mb-3 text-body font-semibold text-ink" id="next-stay-title">
              Your next stay
            </h2>
            <SectionError message={bookings.message} onRetry={bookings.reload} />
          </Card>
        ) : nextStay ? (
          <NextStay booking={nextStay} className="order-2 lg:order-none" now={now} />
        ) : (
          <NextStayEmpty className="order-2 lg:order-none" />
        )}
        <SavedRail className="order-4 lg:order-none" state={favorites} />
      </div>

      <div className="contents lg:col-span-4 lg:grid lg:content-start lg:gap-5">
        <ActivityCard className="order-5 lg:order-none" now={now} state={notifications} />
        <TrustCard className="order-6 lg:order-none" state={profile} />
      </div>

      <MoreLinks className="order-7 lg:order-none lg:col-span-12" />
    </div>
  );
}

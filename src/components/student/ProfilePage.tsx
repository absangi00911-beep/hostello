"use client";

import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import {
  ChevronRight,
  type HostelloIcon,
  ShieldAlert,
  ShieldCheck,
  Bell,
  Clock,
  MapPin,
  Message,
} from "@/components/icons/HostelloIcons";
import { AvatarImage } from "@/components/AvatarImage";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

const VERIFICATION_STATUSES = [
  "NONE",
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

interface StudentProfile {
  name: string;
  avatar: string | null;
  city: string | null;
  bio?: string;
  verificationStatus?: VerificationStatus;
  /** Price alert emails. On unless the user has turned them off. */
  emailNotifications: boolean;
  createdAt: string;
  counts: {
    bookings: number;
    favorites: number;
    reviews: number;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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

  const { bookings, favorites, reviews } = value.data._count;
  if (
    typeof bookings !== "number" ||
    !Number.isInteger(bookings) ||
    bookings < 0 ||
    typeof favorites !== "number" ||
    !Number.isInteger(favorites) ||
    favorites < 0 ||
    typeof reviews !== "number" ||
    !Number.isInteger(reviews) ||
    reviews < 0
  ) {
    return null;
  }

  const bio =
    typeof value.data.bio === "string" && value.data.bio.trim()
      ? value.data.bio.trim()
      : undefined;
  const rawStatus = value.data.verificationStatus;
  const verificationStatus = VERIFICATION_STATUSES.find(
    (status) => status === rawStatus,
  );

  return {
    name: value.data.name,
    avatar: value.data.avatar,
    city: value.data.city,
    bio,
    verificationStatus,
    emailNotifications: value.data.emailNotifications !== false,
    createdAt: value.data.createdAt,
    counts: { bookings, favorites, reviews },
  };
}

function readApiError(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : null;
}

async function loadProfile(signal: AbortSignal): Promise<StudentProfile> {
  const response = await fetch("/api/profile", { signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new Error(readApiError(payload) ?? "Could not load your profile.");
  }

  const profile = parseProfile(payload);
  if (!profile) {
    throw new Error("The profile response was invalid. Please try again.");
  }

  return profile;
}

const memberSinceFormatter = new Intl.DateTimeFormat("en-PK", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "H"
  );
}

const verificationCopy: Record<
  VerificationStatus,
  { title: string; body: string; action: string; icon: HostelloIcon; tone: string }
> = {
  NONE: {
    title: "Student verification",
    body: "Verify your student status to earn a verified badge.",
    action: "Verify",
    icon: ShieldCheck,
    tone: "bg-brand-soft text-brand-dark",
  },
  PENDING: {
    title: "Verification in review",
    body: "We're checking your documents. This usually doesn't take long.",
    action: "View status",
    icon: Clock,
    tone: "bg-warn-soft text-warn-ink",
  },
  APPROVED: {
    title: "You're a verified student",
    body: "Your verified badge is showing on your profile.",
    action: "View details",
    icon: ShieldCheck,
    tone: "bg-brand-soft text-brand-dark",
  },
  REJECTED: {
    title: "Verification needs another look",
    body: "We couldn't verify your last submission. You can send it again.",
    action: "Resubmit",
    icon: ShieldAlert,
    tone: "bg-warn-soft text-warn-ink",
  },
};

const shortcuts: { label: string; hint: string; href: string; icon: HostelloIcon }[] =
  [
    {
      label: "Messages",
      hint: "Chat with hosts",
      href: "/messages",
      icon: Message,
    },
    {
      label: "Availability alerts",
      hint: "Get told when a room opens up",
      href: "/student/availability-alerts",
      icon: Bell,
    },
    {
      label: "Notifications",
      hint: "Updates on your bookings",
      href: "/notifications",
      icon: Bell,
    },
  ];

const cardClassName = "rounded-xl border border-line bg-surface";

function ProfileIdentity({ profile }: { profile: StudentProfile }) {
  return (
    <section aria-label="Profile summary" className={`${cardClassName} p-5`}>
      <div className="flex items-center gap-4">
        <AvatarImage
          alt=""
          className="size-16 flex-none rounded-full object-cover"
          fallback={
            <span
              aria-hidden="true"
              className="grid size-16 flex-none place-items-center rounded-full bg-brand-soft text-title font-bold text-brand-dark"
            >
              {initials(profile.name)}
            </span>
          }
          height={64}
          src={profile.avatar}
          width={64}
        />
        <div className="min-w-0">
          <h2 className="m-0 break-words text-title font-semibold text-ink">
            {profile.name}
          </h2>
          {profile.city ? (
            <p className="m-0 mt-0.5 flex items-center gap-1.5 text-label text-muted">
              <MapPin aria-hidden="true" className="flex-none" size={14} />
              {profile.city}
            </p>
          ) : null}
          <p className="m-0 mt-0.5 text-label text-muted">
            Member since{" "}
            {memberSinceFormatter.format(new Date(profile.createdAt))}
          </p>
          {profile.verificationStatus === "APPROVED" ? (
            <p className="m-0 mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-brand-soft px-2 py-0.5 text-meta font-semibold text-brand-dark">
              <ShieldCheck aria-hidden="true" size={13} />
              Verified student
            </p>
          ) : null}
        </div>
      </div>
      {profile.bio ? (
        <p className="m-0 mt-4 text-body leading-[1.55] text-ink">
          {profile.bio}
        </p>
      ) : null}
    </section>
  );
}

function ActivityRow({
  count,
  hint,
  href,
  label,
}: {
  count: number;
  hint: string;
  href?: string;
  label: string;
}) {
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink">{label}</span>
        <span className="block text-label text-muted">{hint}</span>
      </span>
      <strong className="text-title font-semibold tabular-nums text-ink">
        {count}
      </strong>
      {/* Rows without a destination keep the chevron's space so counts align. */}
      <span aria-hidden="true" className="w-[18px] flex-none text-muted">
        {href ? <ChevronRight size={18} /> : null}
      </span>
    </>
  );
  const layout = "flex min-h-16 items-center gap-4 px-5 py-3";

  return (
    <li>
      {href ? (
        <Link
          className={`${layout} hover:bg-surface-muted focus-visible:outline-2! focus-visible:outline-offset-[-2px]! focus-visible:outline-brand!`}
          href={href}
        >
          {content}
        </Link>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}

export function EmailPreferences({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");

  async function handleChange(next: boolean) {
    setEnabled(next);
    setIsSaving(true);
    setStatus("idle");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ emailNotifications: next }),
      });
      if (!response.ok) throw new Error("Request failed");
      setStatus("saved");
    } catch {
      setEnabled(!next);
      setStatus("failed");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section aria-label="Email preferences" className={`${cardClassName} p-5`}>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          checked={enabled}
          className="mt-1 size-5 flex-none cursor-pointer accent-brand disabled:cursor-wait"
          disabled={isSaving}
          onChange={(event) => void handleChange(event.currentTarget.checked)}
          type="checkbox"
        />
        <span className="min-w-0">
          <span className="block text-body font-semibold text-ink">Price alert emails</span>
          <span className="block text-label text-muted">
            Get an email when a hostel drops below a price you set. Booking and account
            emails are always sent.
          </span>
        </span>
      </label>
      <p
        aria-live="polite"
        className={`m-0 text-label ${status === "failed" ? "mt-2 text-danger" : status === "saved" ? "mt-2 text-muted" : ""}`}
        role="status"
      >
        {status === "saved"
          ? "Saved."
          : status === "failed"
            ? "We couldn\u2019t save that. Please try again."
            : ""}
      </p>
    </section>
  );
}

function SignOutButton() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    setFailed(false);
    try {
      await signOut({ redirectTo: "/" });
    } catch {
      setFailed(true);
      setIsSigningOut(false);
    }
  }

  return (
    <div className="grid gap-2">
      {failed ? (
        <p className="m-0 text-label text-danger" role="alert">
          We couldn&apos;t sign you out. Please try again.
        </p>
      ) : null}
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-white px-4 text-label font-semibold text-ink btn-secondary disabled:cursor-wait disabled:opacity-60"
        disabled={isSigningOut}
        onClick={() => void handleSignOut()}
        type="button"
      >
        <LoadingLabel loading={isSigningOut} loadingText="Signing out…">Sign out</LoadingLabel>
      </button>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <section aria-busy="true" role="status">
      <p className="sr-only">Loading profile...</p>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse">
        {["h-28", "h-24", "h-48"].map((height) => (
          <div className={`${cardClassName} ${height}`} key={height} />
        ))}
      </div>
    </section>
  );
}

function ProfileDetails({ profile }: { profile: StudentProfile }) {
  const verification = verificationCopy[profile.verificationStatus ?? "NONE"];
  const VerificationIcon = verification.icon;
  const { bookings, favorites, reviews } = profile.counts;

  return (
    <div className="grid gap-4">
      <ProfileIdentity profile={profile} />

      <section
        aria-label="Student verification"
        className={`${cardClassName} flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:gap-6`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className={`grid h-10 w-10 flex-none place-items-center rounded-full ${verification.tone}`}
          >
            <VerificationIcon size={20} strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 text-body font-semibold text-ink">
              {verification.title}
            </h2>
            <p className="mt-0.5 m-0 text-label text-muted">
              {verification.body}
            </p>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 flex-none items-center justify-center rounded-lg border border-line bg-white px-4 text-label font-semibold text-ink btn-secondary"
          href="/profile/verification"
        >
          {verification.action}
        </Link>
      </section>

      <section aria-label="Your activity" className={`${cardClassName} overflow-hidden`}>
        <ul className="m-0 list-none divide-y divide-line p-0">
          <ActivityRow
            count={bookings}
            hint={bookings ? "See your trips" : "Find your first hostel"}
            href={bookings ? "/trips" : "/search"}
            label="Bookings"
          />
          <ActivityRow
            count={favorites}
            hint={favorites ? "See your wishlists" : "Save hostels as you browse"}
            href={favorites ? "/wishlists" : "/search"}
            label="Saved hostels"
          />
          <ActivityRow count={reviews} hint="Reviews you have written" label="Reviews" />
        </ul>
      </section>

      <nav
        aria-label="Account shortcuts"
        className={`${cardClassName} overflow-hidden`}
      >
        <ul className="m-0 grid list-none divide-y divide-line p-0">
          {shortcuts.map(({ label, hint, href, icon: Icon }) => (
            <li key={href}>
              <Link
                className="flex min-h-16 items-center gap-4 px-5 py-3 hover:bg-surface-muted focus-visible:outline-2! focus-visible:outline-offset-[-2px]! focus-visible:outline-brand!"
                href={href}
              >
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 flex-none place-items-center rounded-full bg-surface-muted text-ink"
                >
                  <Icon size={19} strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-ink">{label}</span>
                  <span className="block text-label text-muted">{hint}</span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="flex-none text-muted"
                  size={18}
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <EmailPreferences initial={profile.emailNotifications} />

      <SignOutButton />
    </div>
  );
}

function ErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <LoadErrorPanel message={message} onRetry={onRetry} />
  );
}

export function ProfilePageContent({
  error,
  isLoading,
  onRetry,
  profile,
}: {
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
  profile: StudentProfile | null;
}) {
  return (
    <main
      id="main-content"
      className="flex-1 bg-canvas pt-8 pb-8 md:py-14"
    >
      <div className="mx-auto w-[min(calc(100%-var(--page-gutter-mobile)),640px)]">
        <header className="mb-6">
          <h1 className="m-0 text-display font-semibold tracking-[-0.035em] text-ink">
            Profile
          </h1>
          <p className="mt-2 m-0 text-body text-muted">
            Your Hostello account at a glance.
          </p>
        </header>

        {isLoading ? (
          <ProfileSkeleton />
        ) : error ? (
          <ErrorPanel message={error} onRetry={onRetry} />
        ) : profile ? (
          <ProfileDetails profile={profile} />
        ) : (
          <ErrorPanel
            message="Could not load your profile. Please try again."
            onRetry={onRetry}
          />
        )}
      </div>
    </main>
  );
}

export function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void loadProfile(controller.signal)
      .then(setProfile)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            describeRequestError(cause, "Could not load your profile. Please try again."),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  return (
    <ProfilePageContent
      error={error}
      isLoading={isLoading}
      onRetry={() => setRetryCount((count) => count + 1)}
      profile={profile}
    />
  );
}

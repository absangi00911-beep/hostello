"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { CircleCheck, ShieldAlert, ShieldCheck } from "@/components/icons/HostelloIcons";
import { LoadErrorPanel } from "@/components/ui/LoadErrorPanel";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import {
  Avatar,
  Card,
  CardHeader,
  Field,
  Notice,
  SettingRow,
  Switch,
  cardBodyClassName,
  formatDate,
  inputClassName,
} from "./kit";
import {
  parseProfile,
  readApiError,
  type StudentProfile,
  type VerificationStatus,
} from "./student-data";
import { SecurityCard } from "./SecurityCard";

export { parseProfile };

const NAME_MAX = 100;
const BIO_MAX = 500;

const verificationCopy: Record<
  VerificationStatus,
  { label: string; tone: StatusTone; body: string; action: string | null }
> = {
  NONE: {
    label: "Not verified",
    tone: "neutral",
    body: "Upload your student ID to earn the verified badge. Hosts see it on your booking requests.",
    action: "Verify student status",
  },
  PENDING: {
    label: "In review",
    tone: "warning",
    body: "We are checking your document. You will get a notification when it is done.",
    action: "View submission",
  },
  APPROVED: {
    label: "Verified student",
    tone: "info",
    body: "Your badge is shown to hosts on every booking request.",
    action: null,
  },
  REJECTED: {
    label: "Needs another look",
    tone: "danger",
    body: "The last document could not be accepted. Send a clearer photo to try again.",
    action: "Send a new document",
  },
};

/* ------------------------------------------------------------ edit profile */

function ProfileForm({
  onSaved,
  profile,
}: {
  onSaved: (next: Pick<StudentProfile, "name" | "city" | "bio">) => void;
  profile: StudentProfile;
}) {
  const [name, setName] = useState(profile.name);
  const [city, setCity] = useState(profile.city ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "danger"; text: string } | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const dirty =
    name.trim() !== profile.name ||
    city.trim() !== (profile.city ?? "") ||
    bio.trim() !== (profile.bio ?? "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError("Enter your full name (at least 2 characters).");
      return;
    }
    setNameError(null);
    setIsSaving(true);
    setMessage(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed, city: city.trim(), bio: bio.trim() }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readApiError(payload) ?? "We couldn't save your profile.");
      }
      onSaved({ name: trimmed, city: city.trim() || null, bio: bio.trim() || undefined });
      setMessage({ tone: "info", text: "Profile saved." });
    } catch (cause) {
      setMessage({
        tone: "danger",
        text: describeRequestError(cause, "We couldn't save your profile. Please try again."),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card aria-labelledby="profile-form-title">
      <CardHeader
        description="Hosts see your name, city and introduction on booking requests."
        id="profile-form-title"
        title="Your details"
      />
      <form className={`${cardBodyClassName} grid gap-4`} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} size="lg" src={profile.avatar} />
          <p className="m-0 text-label text-muted">
            Your photo comes from the account you signed up with.
          </p>
        </div>
        <Field error={nameError} htmlFor="profile-name" label="Full name">
          <input
            aria-describedby={nameError ? "profile-name-error" : undefined}
            aria-invalid={nameError ? true : undefined}
            autoComplete="name"
            className={inputClassName}
            id="profile-name"
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.currentTarget.value)}
            required
            value={name}
          />
        </Field>
        <Field hint="The city you are studying or looking to live in." htmlFor="profile-city" label="City">
          <input
            aria-describedby="profile-city-hint"
            autoComplete="address-level2"
            className={inputClassName}
            id="profile-city"
            maxLength={100}
            onChange={(event) => setCity(event.currentTarget.value)}
            value={city}
          />
        </Field>
        <Field hint={`${bio.length} / ${BIO_MAX}`} htmlFor="profile-bio" label="About you">
          <textarea
            aria-describedby="profile-bio-hint"
            className={`${inputClassName} min-h-28 resize-y py-2.5`}
            id="profile-bio"
            maxLength={BIO_MAX}
            onChange={(event) => setBio(event.currentTarget.value)}
            placeholder="Course, year, habits. Anything that helps a host say yes."
            value={bio}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className={`${buttonClassName("primary")} cursor-pointer border-0 disabled:cursor-not-allowed`}
            disabled={isSaving || !dirty}
            type="submit"
          >
            <LoadingLabel loading={isSaving} loadingText="Saving…">
              Save changes
            </LoadingLabel>
          </button>
          {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------ side cards */

function VerificationCard({ profile }: { profile: StudentProfile }) {
  const status = profile.verificationStatus ?? "NONE";
  const copy = verificationCopy[status];
  const Icon = status === "APPROVED" ? ShieldCheck : status === "REJECTED" ? ShieldAlert : ShieldCheck;

  return (
    <Card aria-labelledby="verification-title">
      <CardHeader
        action={<StatusBadge tone={copy.tone}>{copy.label}</StatusBadge>}
        id="verification-title"
        title="Student verification"
      />
      <div className={`${cardBodyClassName} grid gap-4`}>
        <p className="m-0 flex gap-3 text-label leading-5 text-muted">
          <Icon aria-hidden="true" className="mt-0.5 flex-none text-brand-dark" size={18} />
          {copy.body}
        </p>
        {copy.action ? (
          <Link className={`${buttonClassName(status === "REJECTED" ? "primary" : "secondary")} justify-self-start`} href="/profile/verification">
            {copy.action}
          </Link>
        ) : null}
      </div>
    </Card>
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
    <Card aria-labelledby="notify-title">
      <CardHeader id="notify-title" title="Notifications" />
      <div className={`${cardBodyClassName} divide-y divide-line`}>
        <SettingRow
          description="An email when a hostel drops below a price you set."
          id="price-alert-emails"
          title="Price alert emails"
        >
          <Switch
            checked={enabled}
            describedBy="price-alert-emails-hint"
            disabled={isSaving}
            labelledBy="price-alert-emails-label"
            onChange={(next) => void handleChange(next)}
          />
        </SettingRow>
        <p className="m-0 pt-3 text-label text-muted">
          Booking and account emails are always sent.{" "}
          <Link className="font-semibold text-brand-dark" href="/student/availability-alerts">
            Manage availability alerts
          </Link>
        </p>
      </div>
      <p
        aria-live="polite"
        className={`m-0 px-4 pb-4 text-label sm:px-5 sm:pb-5 ${status === "failed" ? "text-danger" : "text-muted"} ${status === "idle" ? "hidden" : ""}`}
        role="status"
      >
        {status === "saved" ? "Saved." : status === "failed" ? "We couldn’t save that. Please try again." : ""}
      </p>
    </Card>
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
    <div className="grid justify-items-start gap-2">
      {failed ? (
        <p className="m-0 text-label text-danger" role="alert">
          We couldn&apos;t sign you out. Please try again.
        </p>
      ) : null}
      <button
        className="btn-secondary inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-control-border bg-surface px-4 text-label font-semibold text-ink hover:bg-surface-muted disabled:cursor-wait disabled:opacity-60"
        disabled={isSigningOut}
        onClick={() => void handleSignOut()}
        type="button"
      >
        <LoadingLabel loading={isSigningOut} loadingText="Signing out…">
          Sign out
        </LoadingLabel>
      </button>
    </div>
  );
}

function AccountCard({ profile }: { profile: StudentProfile }) {
  return (
    <Card aria-labelledby="account-title">
      <CardHeader id="account-title" title="Account" />
      <div className={`${cardBodyClassName} grid gap-4`}>
        <dl className="m-0 grid gap-3 text-label">
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="m-0 flex flex-wrap items-center gap-2 font-semibold break-all text-ink">
              {profile.email ?? "Not set"}
              {profile.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-meta font-semibold text-brand-dark">
                  <CircleCheck aria-hidden="true" size={14} />
                  Confirmed
                </span>
              ) : (
                <StatusBadge tone="warning">Not confirmed</StatusBadge>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Member since</dt>
            <dd className="m-0 font-semibold text-ink">{formatDate(profile.createdAt)}</dd>
          </div>
        </dl>
        <SignOutButton />
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------- page body */

function ProfileSkeleton() {
  return (
    <section aria-busy="true" role="status">
      <p className="sr-only">Loading profile...</p>
      <div aria-hidden="true" className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="grid content-start gap-5">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    </section>
  );
}

export function ProfilePageContent({
  error,
  isLoading,
  onProfileChange = () => {},
  onRetry,
  profile,
}: {
  error: string | null;
  isLoading: boolean;
  onProfileChange?: (
    next: Partial<Pick<StudentProfile, "name" | "city" | "bio" | "phone" | "phoneVerified">>,
  ) => void;
  onRetry: () => void;
  profile: StudentProfile | null;
}) {
  if (isLoading) return <ProfileSkeleton />;
  if (error || !profile) {
    return <LoadErrorPanel message={error ?? "Could not load your profile."} onRetry={onRetry} />;
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid min-w-0 content-start gap-5">
        <ProfileForm onSaved={onProfileChange} profile={profile} />
        <SecurityCard
          onPhoneVerified={(phone) => onProfileChange({ phone, phoneVerified: true })}
          profile={profile}
        />
      </div>
      <div className="grid content-start gap-5">
        <VerificationCard profile={profile} />
        <EmailPreferences initial={profile.emailNotifications} />
        <AccountCard profile={profile} />
      </div>
    </div>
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

    fetch("/api/profile", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error(readApiError(payload) ?? "Could not load your profile.");
        const parsed = parseProfile(payload);
        if (!parsed) throw new Error("The profile response was invalid. Please try again.");
        setProfile(parsed);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeRequestError(cause, "Could not load your profile. Please try again."));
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
      onProfileChange={(next) => setProfile((current) => (current ? { ...current, ...next } : current))}
      onRetry={() => setRetryCount((count) => count + 1)}
      profile={profile}
    />
  );
}

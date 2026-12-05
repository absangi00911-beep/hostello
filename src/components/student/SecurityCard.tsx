"use client";

import { useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { PasswordField } from "@/components/auth/PasswordField";
import { CircleCheck } from "@/components/icons/HostelloIcons";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { describeRequestError } from "@/lib/request-errors";
import { Card, CardHeader, Field, Notice, cardBodyClassName, inputClassName } from "./kit";
import { readApiError, type StudentProfile } from "./student-data";

const PASSWORD_HINT =
  "At least 8 characters, with one uppercase letter and one number. Avoid common passwords.";

/** Accepts "0300 1234567", "0300-1234567" and "+92 300 1234567". */
export function normalizePhoneInput(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export function isValidPakistaniPhone(value: string): boolean {
  return /^(\+92|0)[0-9]{10}$/.test(value);
}

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload: unknown = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, payload };
}

const secondaryButton = `${buttonClassName("secondary")} min-h-11 px-4`;

/* ---------------------------------------------------------------- password */

function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [done, setDone] = useState(false);

  if (!hasPassword) {
    return (
      <div>
        <h3 className="m-0 text-body font-semibold text-ink">Password</h3>
        <p className="m-0 mt-1 text-label text-muted">
          You sign in with a code sent to your email, so there is no password to change.
        </p>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next !== confirm) return setError("The new passwords do not match.");
    if (next === current) return setError("Choose a password you have not used here before.");

    setIsSaving(true);
    setError(null);
    try {
      const result = await postJson("/api/profile/change-password", {
        currentPassword: current,
        newPassword: next,
        confirmPassword: confirm,
      });
      if (!result.ok) {
        setError(readApiError(result.payload) ?? "Could not change your password.");
        setIsSaving(false);
        return;
      }
      setDone(true);
      // The server ends every session when the password changes.
      await signOut({ redirectTo: "/login" });
    } catch (cause) {
      setError(describeRequestError(cause, "Could not change your password. Please try again."));
      setIsSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 text-body font-semibold text-ink">Password</h3>
          <p className="m-0 mt-0.5 text-label text-muted">
            Changing it signs you out on every device.
          </p>
        </div>
        {open ? null : (
          <button className={secondaryButton} onClick={() => setOpen(true)} type="button">
            Change password
          </button>
        )}
      </div>
      {open ? (
        <form className="mt-4 grid max-w-md gap-4" onSubmit={(event) => void handleSubmit(event)}>
          <PasswordField
            autoComplete="current-password"
            inputClassName={inputClassName}
            label="Current password"
            name="currentPassword"
            onChange={(event) => setCurrent(event.target.value)}
            required
            value={current}
          />
          <PasswordField
            autoComplete="new-password"
            hint={PASSWORD_HINT}
            inputClassName={inputClassName}
            label="New password"
            name="newPassword"
            onChange={(event) => setNext(event.target.value)}
            required
            value={next}
          />
          <PasswordField
            autoComplete="new-password"
            inputClassName={inputClassName}
            label="Confirm new password"
            name="confirmPassword"
            onChange={(event) => setConfirm(event.target.value)}
            required
            value={confirm}
          />
          {error ? <Notice tone="danger">{error}</Notice> : null}
          {done ? <Notice>Password changed. Signing you out…</Notice> : null}
          <div className="flex flex-wrap gap-2">
            <button
              className={`${buttonClassName("primary")} min-h-11 px-5`}
              disabled={isSaving || !current || !next || !confirm}
              type="submit"
            >
              <LoadingLabel loading={isSaving} loadingText="Saving…">
                Update password
              </LoadingLabel>
            </button>
            <button
              className={secondaryButton}
              disabled={isSaving}
              onClick={() => {
                setOpen(false);
                setError(null);
                setCurrent("");
                setNext("");
                setConfirm("");
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------- phone */

function PhoneSection({
  onVerified,
  phone,
  verified,
}: {
  onVerified: (phone: string) => void;
  phone: string | null;
  verified: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"number" | "code">("number");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const normalized = normalizePhoneInput(number);

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    if (!isValidPakistaniPhone(normalized)) {
      return setError("Enter a Pakistani mobile number, like 0300 1234567.");
    }
    setBusy(true);
    setError(null);
    try {
      const result = await postJson("/api/auth/phone/request-otp", { phone: normalized });
      if (!result.ok) {
        setError(readApiError(result.payload) ?? "Could not send a code.");
      } else {
        setStep("code");
        setCode("");
      }
    } catch (cause) {
      setError(describeRequestError(cause, "Could not send a code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from the text message.");
    setBusy(true);
    setError(null);
    try {
      const result = await postJson("/api/auth/phone/verify-otp", { phone: normalized, otp: code });
      if (!result.ok) {
        setError(readApiError(result.payload) ?? "That code did not work.");
      } else {
        onVerified(normalized);
        setEditing(false);
        setStep("number");
        setNumber("");
        setCode("");
      }
    } catch (cause) {
      setError(describeRequestError(cause, "Could not verify the code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
            Phone number
            {phone && verified ? (
              <span className="inline-flex items-center gap-1 text-meta font-semibold text-brand-dark">
                <CircleCheck aria-hidden="true" size={14} />
                Verified
              </span>
            ) : phone ? (
              <StatusBadge tone="warning">Not verified</StatusBadge>
            ) : null}
          </h3>
          <p className="m-0 mt-0.5 text-label text-muted">
            {phone ?? "Add a number so hosts and Hostello can reach you about bookings."}
          </p>
        </div>
        {editing ? null : (
          <button className={secondaryButton} onClick={() => setEditing(true)} type="button">
            {phone ? "Change number" : "Add number"}
          </button>
        )}
      </div>
      {editing ? (
        step === "number" ? (
          <form className="mt-4 grid max-w-md gap-3" onSubmit={(event) => void sendCode(event)}>
            <Field
              error={error}
              hint="We will text you a 6-digit code."
              htmlFor="security-phone"
              label="Mobile number"
            >
              <input
                autoComplete="tel"
                className={inputClassName}
                id="security-phone"
                inputMode="tel"
                onChange={(event) => setNumber(event.target.value)}
                placeholder="0300 1234567"
                type="tel"
                value={number}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button
                className={`${buttonClassName("primary")} min-h-11 px-5`}
                disabled={busy || !number}
                type="submit"
              >
                <LoadingLabel loading={busy} loadingText="Sending…">
                  Send code
                </LoadingLabel>
              </button>
              <button
                className={secondaryButton}
                disabled={busy}
                onClick={() => {
                  setEditing(false);
                  setError(null);
                }}
                type="button"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <form className="mt-4 grid max-w-md gap-3" onSubmit={(event) => void verify(event)}>
            <Field
              error={error}
              hint={`Sent to ${normalized}. It expires in 10 minutes.`}
              htmlFor="security-otp"
              label="Verification code"
            >
              <input
                autoComplete="one-time-code"
                className={`${inputClassName} tracking-[0.3em]`}
                id="security-otp"
                inputMode="numeric"
                maxLength={6}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                pattern="[0-9]{6}"
                value={code}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button
                className={`${buttonClassName("primary")} min-h-11 px-5`}
                disabled={busy || code.length !== 6}
                type="submit"
              >
                <LoadingLabel loading={busy} loadingText="Checking…">
                  Verify
                </LoadingLabel>
              </button>
              <button
                className={secondaryButton}
                disabled={busy}
                onClick={() => void sendCode()}
                type="button"
              >
                Resend code
              </button>
              <button
                className={secondaryButton}
                disabled={busy}
                onClick={() => {
                  setStep("number");
                  setError(null);
                }}
                type="button"
              >
                Use another number
              </button>
            </div>
          </form>
        )
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------ all devices */

function DevicesSection() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOutEverywhere() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson("/api/profile/sign-out-everywhere", {});
      if (!result.ok) {
        setError(readApiError(result.payload) ?? "Could not sign you out everywhere.");
        setBusy(false);
        return;
      }
      await signOut({ redirectTo: "/login" });
    } catch (cause) {
      setError(describeRequestError(cause, "Could not sign you out everywhere. Please try again."));
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 text-body font-semibold text-ink">Signed-in devices</h3>
          <p className="m-0 mt-0.5 text-label text-muted">
            Lost a phone or used a shared computer? Sign out everywhere, including here.
          </p>
        </div>
        {confirming ? null : (
          <button className={secondaryButton} onClick={() => setConfirming(true)} type="button">
            Sign out everywhere
          </button>
        )}
      </div>
      {confirming ? (
        <div className="mt-4 grid max-w-md gap-3">
          {error ? <Notice tone="danger">{error}</Notice> : null}
          <div className="flex flex-wrap gap-2">
            <button
              className={`${buttonClassName("primary")} min-h-11 px-5`}
              disabled={busy}
              onClick={() => void handleSignOutEverywhere()}
              type="button"
            >
              <LoadingLabel loading={busy} loadingText="Signing out…">
                Yes, sign out everywhere
              </LoadingLabel>
            </button>
            <button
              className={secondaryButton}
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------ delete account */

function DeleteSection({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const ready = confirmation === "DELETE" && (!hasPassword || password.length > 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    setIsDeleting(true);
    setError(null);
    try {
      const result = await postJson("/api/auth/delete-account", {
        confirmation,
        ...(hasPassword ? { password } : {}),
      });
      if (!result.ok) {
        setError(readApiError(result.payload) ?? "Could not start account deletion.");
        setIsDeleting(false);
        return;
      }
      await signOut({ redirectTo: "/" });
    } catch (cause) {
      setError(describeRequestError(cause, "Could not start account deletion. Please try again."));
      setIsDeleting(false);
    }
  }

  return (
    <div className="rounded-lg border border-danger p-4">
      <h3 className="m-0 text-body font-semibold text-danger">Delete account</h3>
      <p className="m-0 mt-1 text-label text-muted">
        Removes your profile, saved hostels and alerts. You can&apos;t delete while you have a pending
        or upcoming stay.
      </p>
      {open ? (
        <form className="mt-4 grid max-w-md gap-4" onSubmit={(event) => void handleSubmit(event)}>
          <Field htmlFor="delete-confirmation" label="Type DELETE to confirm">
            <input
              autoCapitalize="characters"
              autoComplete="off"
              className={inputClassName}
              id="delete-confirmation"
              onChange={(event) => setConfirmation(event.target.value)}
              value={confirmation}
            />
          </Field>
          {hasPassword ? (
            <PasswordField
              autoComplete="current-password"
              inputClassName={inputClassName}
              label="Your password"
              name="deletePassword"
              onChange={(event) => setPassword(event.target.value)}
              required
              value={password}
            />
          ) : null}
          {error ? <Notice tone="danger">{error}</Notice> : null}
          <div className="flex flex-wrap gap-2">
            <button
              className={`${buttonClassName("danger")} min-h-11 px-5`}
              disabled={!ready || isDeleting}
              type="submit"
            >
              <LoadingLabel loading={isDeleting} loadingText="Deleting…">
                Delete my account
              </LoadingLabel>
            </button>
            <button
              className={secondaryButton}
              disabled={isDeleting}
              onClick={() => {
                setOpen(false);
                setError(null);
                setConfirmation("");
                setPassword("");
              }}
              type="button"
            >
              Keep my account
            </button>
          </div>
        </form>
      ) : (
        <button
          className={`${buttonClassName("danger")} mt-3 min-h-11 px-4`}
          onClick={() => setOpen(true)}
          type="button"
        >
          Delete account…
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- card */

export function SecurityCard({
  onPhoneVerified,
  profile,
}: {
  onPhoneVerified: (phone: string) => void;
  profile: StudentProfile;
}) {
  return (
    <Card aria-labelledby="security-title">
      <CardHeader id="security-title" title="Security" />
      <div className={`${cardBodyClassName} grid gap-6`}>
        <PasswordSection hasPassword={profile.hasPassword} />
        <hr className="m-0 border-0 border-t border-line" />
        <PhoneSection
          onVerified={onPhoneVerified}
          phone={profile.phone}
          verified={profile.phoneVerified}
        />
        <hr className="m-0 border-0 border-t border-line" />
        <DevicesSection />
        <hr className="m-0 border-0 border-t border-line" />
        <DeleteSection hasPassword={profile.hasPassword} />
      </div>
    </Card>
  );
}

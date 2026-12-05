"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { isCommonPassword, signupSchema } from "@hostello/shared/validations";
import {
  AuthNotice,
  authButtonClassName,
  authInputClassName,
  authLinkClassName,
} from "./AuthPageShell";
import { PasswordField } from "./PasswordField";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

export type SignupRole = "STUDENT" | "OWNER";

const SEND_FAILED = "We couldn't send a code just now. Please try again.";
const VERIFY_FAILED = "That code is invalid or has expired. Request a new one.";
const CREATE_FAILED = "We couldn't create your account. Please try again.";

const textButtonClassName =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[8px] border-0 bg-transparent px-2 text-label font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-70";

function readFirstFieldError(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const details = (payload as { details?: unknown }).details;
  if (typeof details !== "object" || details === null) return null;
  const fieldErrors = (details as { fieldErrors?: unknown }).fieldErrors;
  if (typeof fieldErrors !== "object" || fieldErrors === null) return null;
  for (const messages of Object.values(fieldErrors)) {
    if (Array.isArray(messages) && typeof messages[0] === "string") {
      return messages[0];
    }
  }
  return null;
}

function readString(payload: unknown, key: "error" | "code" | "grant"): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

function hasAccount(payload: unknown): boolean {
  return (
    typeof payload === "object" &&
    payload !== null &&
    (payload as { needsName?: unknown }).needsName === false
  );
}

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload: unknown = await response.json().catch(() => null);
  return { response, payload };
}

export function validateSignupPassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Include at least one number.";
  if (isCommonPassword(password)) return "That password is too common. Choose a different one.";
  return null;
}

/**
 * Sign-up in two steps: the details, then the code sent to the email address.
 * The account is created only after the code, and the person is logged in.
 */
export function SignupForm({ initialRole }: { initialRole: SignupRole }) {
  const router = useRouter();
  const [role, setRole] = useState<SignupRole>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"details" | "code" | "exists" | "created">("details");
  const [code, setCode] = useState("");
  // Proof that the code was entered. Kept so a failed request can be retried
  // without asking for another code.
  const [grant, setGrant] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const address = email.trim();

  function details() {
    return {
      name: name.trim(),
      email: address,
      phone: phone.trim(),
      password,
      confirmPassword,
      role,
    };
  }

  function clearMessages() {
    setErrorMessage(null);
    setStatusMessage(null);
  }

  async function sendCode(): Promise<boolean> {
    const { response, payload } = await postJson("/api/auth/email-otp", { email: address });
    if (!response.ok) {
      setErrorMessage(readString(payload, "error") ?? SEND_FAILED);
      return false;
    }
    setCode("");
    setGrant(null);
    return true;
  }

  async function logIn(
    provider: "credentials" | "email-otp",
    credentials: Record<string, string>,
    destination: string,
  ): Promise<boolean> {
    try {
      const result = await signIn(provider, { ...credentials, redirect: false, redirectTo: destination });
      if (result?.error || !result?.ok) return false;
    } catch {
      return false;
    }
    router.replace(destination);
    router.refresh();
    return true;
  }

  async function handleDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessages();

    const passwordError = validateSignupPassword(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    // Every other rule the server applies, checked before a code is sent.
    const checked = signupSchema.safeParse(details());
    if (!checked.success) {
      setErrorMessage(checked.error.issues[0]?.message ?? CREATE_FAILED);
      return;
    }

    setIsSubmitting(true);
    try {
      if (await sendCode()) setStep("code");
    } catch {
      setErrorMessage(SEND_FAILED);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessages();
    if (!grant && code.length !== 6) {
      setErrorMessage("Enter the 6-digit code sent to your email.");
      return;
    }

    setIsSubmitting(true);
    let leaving = false;
    try {
      let proof = grant;
      if (!proof) {
        const { response, payload } = await postJson("/api/auth/email-otp/verify", { email: address, code });
        proof = response.ok ? readString(payload, "grant") : null;
        if (!proof) {
          setErrorMessage(readString(payload, "error") ?? VERIFY_FAILED);
          return;
        }
        setGrant(proof);
        if (hasAccount(payload)) {
          setStep("exists");
          return;
        }
      }

      const { response, payload } = await postJson("/api/auth/signup", { ...details(), grant: proof });
      if (!response.ok) {
        const reason = readString(payload, "code");
        if (reason === "account_exists") {
          setGrant(null);
          setStep("exists");
          return;
        }
        if (reason === "email_proof_required") {
          setGrant(null);
          setCode("");
        }
        setErrorMessage(readFirstFieldError(payload) ?? readString(payload, "error") ?? CREATE_FAILED);
        return;
      }

      leaving = await logIn("credentials", { email: address, password }, role === "OWNER" ? "/owner" : "/student");
      if (!leaving) setStep("created");
    } catch {
      setErrorMessage(CREATE_FAILED);
    } finally {
      if (!leaving) setIsSubmitting(false);
    }
  }

  async function handleResend() {
    clearMessages();
    setIsSubmitting(true);
    try {
      if (await sendCode()) setStatusMessage("We sent a new code. Earlier codes no longer work.");
    } catch {
      setErrorMessage(SEND_FAILED);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleExistingLogin() {
    if (!grant) return;
    clearMessages();
    setIsSubmitting(true);
    const leaving = await logIn("email-otp", { email: address, grant }, "/");
    if (!leaving) {
      setGrant(null);
      setErrorMessage("We couldn't log you in with that code. Use the log in page instead.");
      setIsSubmitting(false);
    }
  }

  function editDetails() {
    clearMessages();
    setCode("");
    setGrant(null);
    setStep("details");
  }

  if (step === "exists") {
    return (
      <div className="grid gap-4">
        <AuthNotice focusOnMount tone="success">
          You already have a HostelLo account for {address}. Nothing about it has
          changed, and the password you just entered was not saved.
        </AuthNotice>
        {errorMessage ? <AuthNotice tone="error">{errorMessage}</AuthNotice> : null}
        {grant ? (
          <button
            className={authButtonClassName}
            disabled={isSubmitting}
            onClick={() => void handleExistingLogin()}
            type="button"
          >
            <LoadingLabel loading={isSubmitting} loadingText="Logging in…">Log in to my account</LoadingLabel>
          </button>
        ) : (
          <Link className={authButtonClassName} href="/login">
            Go to log in
          </Link>
        )}
        <p className="m-0 text-center text-label text-muted">
          <Link className={authLinkClassName} href="/forgot-password">
            Forgot your password? Reset it
          </Link>
        </p>
      </div>
    );
  }

  if (step === "created") {
    return (
      <div className="grid gap-4">
        <AuthNotice focusOnMount tone="success">
          Your account is ready. Log in to continue.
        </AuthNotice>
        <Link className={authButtonClassName} href="/login">
          Go to log in
        </Link>
      </div>
    );
  }

  if (step === "code") {
    return (
      <>
        <p className="mb-4 mt-0 break-words text-body text-ink" id="signup-code-help">
          Enter the 6-digit code we sent to <strong>{address}</strong>. Your account
          is created once the code is confirmed.
        </p>
        {errorMessage ? <AuthNotice tone="error">{errorMessage}</AuthNotice> : null}
        {statusMessage ? <AuthNotice tone="success">{statusMessage}</AuthNotice> : null}
        <form className="grid gap-[14px]" onSubmit={handleCode}>
          <label className="grid gap-[6px] text-label font-semibold text-ink">
            <span>6-digit code</span>
            <input
              aria-describedby="signup-code-help"
              autoComplete="one-time-code"
              autoFocus
              className={authInputClassName}
              inputMode="numeric"
              name="code"
              onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6))}
              required
              type="text"
              value={code}
            />
          </label>
          <button className={authButtonClassName} disabled={isSubmitting} type="submit">
            <LoadingLabel loading={isSubmitting} loadingText="Creating account…">Create account</LoadingLabel>
          </button>
        </form>
        <div className="mt-2 flex flex-wrap justify-between gap-3">
          <button className={textButtonClassName} disabled={isSubmitting} onClick={editDetails} type="button">
            Change details
          </button>
          <button className={textButtonClassName} disabled={isSubmitting} onClick={() => void handleResend()} type="button">
            Resend code
          </button>
        </div>
        <p className="mb-0 mt-3 text-center text-label text-muted">
          No email yet? Check your spam folder.
        </p>
      </>
    );
  }

  return (
    <>
      {errorMessage ? <AuthNotice tone="error">{errorMessage}</AuthNotice> : null}
      <form className="grid gap-[14px]" onSubmit={handleDetails}>
        <fieldset className="m-0 grid gap-[6px] border-0 p-0">
          <legend className="mb-[6px] p-0 text-label font-semibold text-ink">
            I am a
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["STUDENT", "Student"],
                ["OWNER", "Hostel owner"],
              ] as const
            ).map(([value, label]) => (
              <label
                className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-line bg-white text-body font-semibold text-ink has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-dark has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                key={value}
              >
                <input
                  checked={role === value}
                  className="sr-only"
                  name="role"
                  onChange={() => setRole(value)}
                  type="radio"
                  value={value}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="grid gap-[6px] text-label font-semibold text-ink">
          <span>Full name</span>
          <input
            autoComplete="name"
            className={authInputClassName}
            maxLength={80}
            name="name"
            onChange={(event) => setName(event.currentTarget.value)}
            required
            type="text"
            value={name}
          />
        </label>

        <label className="grid gap-[6px] text-label font-semibold text-ink">
          <span>Email</span>
          <input
            autoCapitalize="none"
            autoComplete="email"
            className={authInputClassName}
            inputMode="email"
            spellCheck={false}
            name="email"
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label className="grid gap-[6px] text-label font-semibold text-ink">
          <span>
            Phone <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            autoComplete="tel"
            className={authInputClassName}
            inputMode="tel"
            name="phone"
            onChange={(event) => setPhone(event.currentTarget.value)}
            placeholder="03001234567"
            type="tel"
            value={phone}
          />
        </label>

        <PasswordField
          autoComplete="new-password"
          hint="At least 8 characters, with one uppercase letter and one number. Avoid common passwords."
          inputClassName={authInputClassName}
          label="Password"
          name="password"
          onChange={(event) => setPassword(event.currentTarget.value)}
          required
          value={password}
        />

        <PasswordField
          autoComplete="new-password"
          inputClassName={authInputClassName}
          label="Confirm password"
          name="confirmPassword"
          onChange={(event) => setConfirmPassword(event.currentTarget.value)}
          required
          value={confirmPassword}
        />

        <p className="m-0 text-label text-muted">
          Before you sign up, you can read our{" "}
          <Link
            className={authLinkClassName}
            href="/terms"
            rel="noopener noreferrer"
            target="_blank"
          >
            Terms of Service<span className="sr-only"> (opens in a new tab)</span>
          </Link>{" "}
          and{" "}
          <Link
            className={authLinkClassName}
            href="/privacy"
            rel="noopener noreferrer"
            target="_blank"
          >
            Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
          </Link>
          .
        </p>

        <button
          className={authButtonClassName}
          disabled={isSubmitting}
          type="submit"
        >
          <LoadingLabel loading={isSubmitting} loadingText="Sending code…">Continue</LoadingLabel>
        </button>
      </form>

      <p className="mb-0 mt-5 text-center text-label text-muted">
        Already have an account?{" "}
        <Link className={authLinkClassName} href="/login">
          Log in
        </Link>
      </p>
    </>
  );
}

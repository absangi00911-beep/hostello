"use client";

import { useState, type FormEvent, useId } from "react";
import {
  AuthNotice,
  authButtonClassName,
  authInputClassName,
} from "./AuthPageShell";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

const MESSAGE_MAX = 5_000;
const MESSAGE_MIN = 20;

/**
 * Mirrors the rules shown next to the fields so people hear about a problem straight away
 * instead of after a round trip. The server still validates everything.
 */
export function validateContactFields(fields: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): string | null {
  if (!fields.name.trim()) return "Enter your name.";
  if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) {
    return "Enter an email address we can reply to.";
  }
  if (!fields.subject.trim()) return "Enter a subject.";
  if (fields.message.trim().length < MESSAGE_MIN) {
    return `Your message needs at least ${MESSAGE_MIN} characters so we can help properly.`;
  }
  return null;
}

const labelClassName =
  "grid gap-[6px] text-label font-semibold text-ink";

export function ContactForm({
  defaultEmail = "",
  defaultName = "",
}: {
  defaultEmail?: string;
  defaultName?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const countId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const problem = validateContactFields({ name, email, subject, message });
    if (problem) {
      setErrorMessage(problem);
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const apiMessage = (key: "error" | "message") =>
        typeof payload === "object" &&
        payload !== null &&
        typeof (payload as Record<string, unknown>)[key] === "string"
          ? ((payload as Record<string, string>)[key] as string)
          : null;

      if (!response.ok) {
        setErrorMessage(
          apiMessage("error") ??
            "We couldn't send your message. Please try again.",
        );
        return;
      }
      setSuccessMessage(
        apiMessage("message") ?? "Message sent! We'll reply within 24 hours.",
      );
      setSubject("");
      setMessage("");
    } catch {
      setErrorMessage("We couldn't send your message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {errorMessage ? <AuthNotice tone="error">{errorMessage}</AuthNotice> : null}
      {successMessage ? (
        <AuthNotice focusOnMount tone="success">
          {successMessage}
        </AuthNotice>
      ) : null}
      <form className="grid gap-[14px]" noValidate onSubmit={handleSubmit}>
        <label className={labelClassName}>
          <span>Name</span>
          <input
            autoComplete="name"
            className={authInputClassName}
            maxLength={100}
            name="name"
            onChange={(event) => setName(event.currentTarget.value)}
            required
            type="text"
            value={name}
          />
        </label>
        <label className={labelClassName}>
          <span>Email</span>
          <input
            autoCapitalize="none"
            autoComplete="email"
            className={authInputClassName}
            inputMode="email"
            maxLength={254}
            name="email"
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
            spellCheck={false}
            type="email"
            value={email}
          />
        </label>
        <label className={labelClassName}>
          <span>Subject</span>
          <input
            className={authInputClassName}
            maxLength={200}
            name="subject"
            onChange={(event) => setSubject(event.currentTarget.value)}
            required
            type="text"
            value={subject}
          />
        </label>
        <div className="grid gap-[6px]">
          <label className={labelClassName}>
            <span>Message</span>
            <textarea
              aria-describedby={countId}
              className={`${authInputClassName} min-h-[140px] resize-y py-3`}
              maxLength={MESSAGE_MAX}
              name="message"
              onChange={(event) => setMessage(event.currentTarget.value)}
              required
              value={message}
            />
          </label>
          <p className="m-0 text-label text-muted" id={countId}>
            At least {MESSAGE_MIN} characters · {message.length}/{MESSAGE_MAX}
          </p>
        </div>
        <button
          className={authButtonClassName}
          disabled={isSubmitting}
          type="submit"
        >
          <LoadingLabel loading={isSubmitting} loadingText="Sending…">Send message</LoadingLabel>
        </button>
      </form>
    </>
  );
}

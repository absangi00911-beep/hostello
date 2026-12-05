"use client";

import { useEffect, useState, type FormEvent } from "react";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { ShieldAlert, ShieldCheck } from "@/components/icons/HostelloIcons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClassName } from "@/components/ui/buttonStyles";
import { prepareImageForUpload } from "@/lib/client-image-prepare";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";
import { Card, CardHeader, cardBodyClassName } from "./kit";
import { verificationCopy } from "./verification-copy";

export type VerificationStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

const MAX_FILE_BYTES = 4_000_000;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseVerificationStatus(value: unknown): VerificationStatus | null {
  if (!isRecord(value) || !isRecord(value.data)) return null;
  const status = value.data.verificationStatus;
  return status === "NONE" ||
    status === "PENDING" ||
    status === "APPROVED" ||
    status === "REJECTED"
    ? status
    : null;
}

export function validateVerificationFile(
  file: Pick<File, "size" | "type"> | null,
): string | null {
  if (!file) return "Choose a document to upload.";
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Upload a JPEG, PNG, WebP, or PDF document.";
  }
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_FILE_BYTES) return "File too large. Maximum size is 4MB.";
  return null;
}

function readApiError(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string" ? value.error : null;
}

const howItWorks = [
  "Take a clear photo of your student ID, or use a PDF that shows you are enrolled.",
  "Upload it below. It is stored privately.",
  "We tell you the result in your notifications.",
];

export function StudentVerificationPage() {
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/profile", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(readApiError(payload) ?? "Could not load your verification status.");
        }
        const parsed = parseVerificationStatus(payload);
        if (!parsed) throw new Error("Could not load your verification status.");
        setStatus(parsed);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load your verification status."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!file) {
      setErrorMessage(validateVerificationFile(null));
      return;
    }

    setIsSubmitting(true);
    try {
      // ID photos taken on a phone are usually over the limit; shrink images (not PDFs) first.
      const candidate =
        file.type === "application/pdf"
          ? file
          : await prepareImageForUpload(file, MAX_FILE_BYTES);
      const fileError = validateVerificationFile(candidate);
      if (fileError) {
        setErrorMessage(
          candidate === file && file.size > MAX_FILE_BYTES && file.type.startsWith("image/")
            ? "This photo is over 4MB and could not be resized. Try a smaller image."
            : fileError,
        );
        return;
      }

      const form = new FormData();
      form.set("file", candidate);
      const uploadResponse = await fetch("/api/user/verify-student/upload", {
        method: "POST",
        body: form,
      });
      const uploadPayload: unknown = await uploadResponse.json().catch(() => null);
      if (
        !uploadResponse.ok ||
        !isRecord(uploadPayload) ||
        typeof uploadPayload.key !== "string"
      ) {
        throw new Error(readApiError(uploadPayload) ?? "The upload failed. Please try again.");
      }

      const submitResponse = await fetch("/api/user/verify-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docKey: uploadPayload.key }),
      });
      const submitPayload: unknown = await submitResponse.json().catch(() => null);
      if (!submitResponse.ok) {
        throw new Error(
          readApiError(submitPayload) ?? "Your document could not be submitted.",
        );
      }

      setFile(null);
      setJustSubmitted(true);
      setStatus("PENDING");
    } catch (error) {
      setErrorMessage(
        describeRequestError(error, "Your document could not be submitted."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const copy = status ? verificationCopy[status] : null;
  const Icon = status === "REJECTED" ? ShieldAlert : ShieldCheck;

  return (
    <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-5">
      <Card aria-labelledby="verification-title">
        <CardHeader
          action={copy ? <StatusBadge tone={copy.tone}>{copy.label}</StatusBadge> : undefined}
          id="verification-title"
          title="Your verification"
        />
        <div className={`${cardBodyClassName} grid gap-5`}>
          {isLoading ? (
            <LoadingState className="text-muted" message="Loading verification status..." />
          ) : loadError || !status || !copy ? (
            <p className="m-0 rounded-lg bg-surface-muted p-4 text-danger" role="alert">
              {loadError ?? "Could not load your verification status."}
            </p>
          ) : (
            <>
              <p className="m-0 flex gap-3 text-body leading-6 text-ink">
                <Icon aria-hidden="true" className="mt-1 flex-none text-brand-dark" size={20} />
                {status === "APPROVED"
                  ? "You're verified. A verified student badge shows on your profile."
                  : status === "PENDING"
                    ? "Your document is under review. We'll notify you once it's decided."
                    : status === "REJECTED"
                      ? "Your last document wasn't approved. You can upload a clearer or different document below."
                      : copy.body}
              </p>
              {justSubmitted ? (
                <AuthNotice focusOnMount tone="success">
                  Document received. We&apos;ll notify you once it&apos;s decided.
                </AuthNotice>
              ) : null}
              {status === "NONE" || status === "REJECTED" ? (
                <>
                  {status === "NONE" ? (
                    <ol className="m-0 grid list-none gap-3 p-0">
                      {howItWorks.map((step, index) => (
                        <li className="flex gap-3 text-label leading-5 text-muted" key={step}>
                          <span
                            aria-hidden="true"
                            className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand-soft text-meta font-semibold text-brand-dark"
                          >
                            {index + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  {errorMessage ? <AuthNotice tone="error">{errorMessage}</AuthNotice> : null}
                  <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
                    <label className="grid gap-2 text-label font-semibold text-ink">
                      <span>Document (JPEG, PNG, WebP or PDF)</span>
                      <span className="text-label font-normal text-muted">
                        Photos over 4MB are resized automatically. PDFs must be 4MB or smaller.
                      </span>
                      <input
                        accept={ACCEPTED_TYPES.join(",")}
                        className="w-full text-body font-normal text-ink file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-[8px] file:border file:border-control-border file:bg-white file:px-4 file:text-label file:font-semibold file:text-ink hover:file:bg-surface-muted"
                        name="file"
                        onChange={(event) => {
                          setFile(event.currentTarget.files?.[0] ?? null);
                          setErrorMessage(null);
                        }}
                        type="file"
                      />
                    </label>
                    <button
                      className={`${buttonClassName("primary")} min-h-11 justify-self-start px-5`}
                      disabled={isSubmitting}
                      type="submit"
                    >
                      <LoadingLabel loading={isSubmitting} loadingText="Submitting…">
                        Submit for review
                      </LoadingLabel>
                    </button>
                  </form>
                </>
              ) : null}
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { formatPrice } from "@hostello/shared";
import { describeRequestError } from "@/lib/request-errors";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { LoadingState } from "@/components/ui/LoadingState";

export interface RoommatePost {
  id: string;
  bio: string;
  budget: number | null;
  moveIn: string | null;
  expiresAt: string;
  userId: string;
  user: { name: string; city: string | null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPost(value: unknown): value is Record<string, unknown> & {
  id: string;
  bio: string;
  expiresAt: string;
  userId: string;
  user: Record<string, unknown> & { name: string };
} {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.bio === "string" &&
    typeof value.expiresAt === "string" &&
    typeof value.userId === "string" &&
    isRecord(value.user) &&
    typeof value.user.name === "string"
  );
}

export function parsePosts(value: unknown): RoommatePost[] | null {
  if (!isRecord(value) || !Array.isArray(value.data)) return null;
  if (!value.data.every(isPost)) return null;
  return value.data.map((post) => ({
    id: post.id,
    bio: post.bio,
    budget: typeof post.budget === "number" ? post.budget : null,
    moveIn: typeof post.moveIn === "string" ? post.moveIn : null,
    expiresAt: post.expiresAt,
    userId: post.userId,
    user: {
      name: post.user.name,
      city: typeof post.user.city === "string" ? post.user.city : null,
    },
  }));
}

export function validatePostInput(input: {
  bio: string;
  budget: string;
}): string | null {
  if (!input.bio.trim()) return "Tell other students a little about yourself.";
  if (input.bio.trim().length > 200)
    return "Keep your bio under 200 characters.";
  if (input.budget.trim() !== "") {
    const budget = Number(input.budget);
    if (!Number.isSafeInteger(budget) || budget <= 0) {
      return "Budget must be a positive whole number of rupees.";
    }
  }
  return null;
}

export function validateReportReason(reason: string): string | null {
  const length = reason.trim().length;
  if (length < 3 || length > 500) {
    return "Describe the problem in 3 to 500 characters.";
  }
  return null;
}

function readApiError(value: unknown, fallback: string): string {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : fallback;
}

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * "Budget PKR 8,000/month · Move-in 20 Dec 2026" for a post, or null when it has
 * neither, so the page doesn't draw an empty line. Used for every post on the
 * page, including your own, so you can see what you published.
 */
export function describePostDetails(
  post: Pick<RoommatePost, "budget" | "moveIn">,
): string | null {
  const parts = [
    post.budget !== null ? `Budget ${formatPrice(post.budget)}/month` : null,
    post.moveIn ? `Move-in ${dateFormatter.format(new Date(post.moveIn))}` : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(" · ") : null;
}

const inputClassName =
  "min-h-[44px] w-full rounded-[8px] border border-muted bg-white px-3 text-body text-ink focus-visible:border-brand! focus-visible:outline-brand!";
const buttonClassName =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-line bg-white px-4 text-label font-semibold text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06)] transition-[background-color,border-color,box-shadow,translate] duration-150 enabled:hover:border-line-strong enabled:hover:bg-surface-muted active:translate-y-px active:bg-line active:shadow-none disabled:shadow-none disabled:active:translate-y-0 motion-reduce:transition-none motion-reduce:active:translate-y-0 disabled:cursor-wait disabled:opacity-70 btn-secondary";
const primaryButtonClassName =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[8px] border-0 bg-brand px-5 text-body font-[650] text-white enabled:hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70";

export function RoommatesPage({
  currentUserId,
  hostelParam,
}: {
  currentUserId: string;
  hostelParam: string;
}) {
  const endpoint = `/api/hostels/${encodeURIComponent(hostelParam)}/roommates`;
  const [posts, setPosts] = useState<RoommatePost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [bio, setBio] = useState("");
  const [budget, setBudget] = useState("");
  const [moveIn, setMoveIn] = useState("");

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const bioCountId = useId();

  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const response = await fetch(endpoint, { signal });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          readApiError(payload, "Could not load roommate posts."),
        );
      }
      const parsed = parsePosts(payload);
      if (!parsed) throw new Error("Could not load roommate posts.");
      return parsed;
    },
    [endpoint],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((result) => {
        setPosts(result);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          describeRequestError(error, "Could not load roommate posts."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (notice || actionError) {
      feedbackRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [notice, actionError]);

  const ownPost = posts.find((post) => post.userId === currentUserId) ?? null;
  const otherPosts = posts.filter((post) => post.userId !== currentUserId);

  function startEditing(post: RoommatePost) {
    setBio(post.bio);
    setBudget(post.budget === null ? "" : String(post.budget));
    setMoveIn(post.moveIn ? post.moveIn.slice(0, 10) : "");
    setNotice(null);
    setActionError(null);
    setConfirmingDelete(false);
    bioRef.current?.focus();
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setNotice(null);

    const validationError = validatePostInput({ bio, budget });
    if (validationError) {
      setActionError(validationError);
      return;
    }

    setIsBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio: bio.trim(),
          budget: budget.trim() === "" ? null : Number(budget),
          moveIn: moveIn === "" ? null : moveIn,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readApiError(payload, "Could not save your post."));
      }
      setPosts(await load());
      setNotice("Your post is live for the next 30 days.");
      setBio("");
      setBudget("");
      setMoveIn("");
    } catch (error) {
      setActionError(
        describeRequestError(error, "Could not save your post."),
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function deleteOwnPost(post: RoommatePost) {
    setIsBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/roommates/${encodeURIComponent(post.id)}`,
        {
          method: "DELETE",
        },
      );
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        throw new Error(readApiError(payload, "Could not delete your post."));
      }
      setPosts((current) => current.filter((entry) => entry.id !== post.id));
      setConfirmingDelete(false);
      setNotice("Your post was deleted.");
    } catch (error) {
      setActionError(
        describeRequestError(error, "Could not delete your post."),
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function submitReport(
    event: FormEvent<HTMLFormElement>,
    post: RoommatePost,
  ) {
    event.preventDefault();
    setActionError(null);
    setNotice(null);

    const reasonError = validateReportReason(reason);
    if (reasonError) {
      setActionError(reasonError);
      return;
    }

    setIsBusy(true);
    try {
      const response = await fetch(
        `/api/roommates/${encodeURIComponent(post.id)}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason.trim() }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readApiError(payload, "Could not send your report."));
      }
      setReportingId(null);
      setReason("");
      setNotice("Thanks. Your report was sent to the HostelLo team.");
    } catch (error) {
      setActionError(
        describeRequestError(error, "Could not send your report."),
      );
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[760px] flex-1 px-4 pb-8 pt-8"
    >
      <Link
        className="text-label font-semibold text-brand hover:underline"
        href={`/hostels/${encodeURIComponent(hostelParam)}`}
      >
        ← Back to hostel
      </Link>
      <h1 className="mb-1 mt-3 text-display font-bold text-ink">
        Roommates for this hostel
      </h1>
      <p className="mb-6 mt-0 text-muted">
        Posts from other students looking for a roommate here. Posts expire
        after 30 days.
      </p>

      <div className="scroll-mt-4" ref={feedbackRef}>
        {notice ? (
          <p
            className="mb-4 rounded-xl bg-brand-soft px-[13px] py-[11px] text-label text-brand-dark"
            role="status"
          >
            {notice}
          </p>
        ) : null}
        {actionError ? (
          <p
            className="mb-4 rounded-xl bg-surface-muted px-[13px] py-[11px] text-label text-danger"
            role="alert"
          >
            {actionError}
          </p>
        ) : null}
      </div>

      {isLoading ? (
        <LoadingState className="text-muted" message="Loading roommate posts…" />
      ) : loadError ? (
        <p className="rounded-xl bg-surface-muted p-4 text-danger" role="alert">
          {loadError}
        </p>
      ) : (
        <>
          <section
            aria-label="Your post"
            className="mb-6 rounded-xl border border-line bg-surface p-5"
          >
            <h2 className="m-0 mb-3 text-body font-semibold text-ink">
              {ownPost
                ? "Your post"
                : "Post that you're looking for a roommate"}
            </h2>

            {ownPost ? (
              <div className="mb-4 rounded-[10px] bg-surface-muted p-3">
                <p className="m-0 text-ink">{ownPost.bio}</p>
                {describePostDetails(ownPost) ? (
                  <p className="mb-0 mt-2 text-label text-muted">
                    {describePostDetails(ownPost)}
                  </p>
                ) : null}
                <p className="mb-0 mt-2 text-label text-muted">
                  Expires {dateFormatter.format(new Date(ownPost.expiresAt))}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className={buttonClassName}
                    disabled={isBusy}
                    onClick={() => startEditing(ownPost)}
                    type="button"
                  >
                    Edit
                  </button>
                  {confirmingDelete ? null : (
                    <button
                      className={buttonClassName}
                      disabled={isBusy}
                      onClick={() => setConfirmingDelete(true)}
                      type="button"
                    >
                      Delete
                    </button>
                  )}
                </div>
                {confirmingDelete ? (
                  <div
                    className="mt-3 border-t border-line pt-3"
                    role="group"
                    aria-label="Confirm deleting your post"
                  >
                    <p className="m-0 text-label font-semibold text-ink">
                      Delete your post? Other students will no longer see it.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        className={buttonClassName}
                        disabled={isBusy}
                        onClick={() => deleteOwnPost(ownPost)}
                        type="button"
                      >
                        <LoadingLabel loading={isBusy} loadingText="Deleting…">Yes, delete post</LoadingLabel>
                      </button>
                      <button
                        className={buttonClassName}
                        disabled={isBusy}
                        onClick={() => setConfirmingDelete(false)}
                        type="button"
                      >
                        Keep post
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <form className="grid gap-3" noValidate onSubmit={savePost}>
              <label className="grid gap-1 text-label font-semibold text-ink">
                <span>About you</span>
                <textarea
                  aria-describedby={bioCountId}
                  className={`${inputClassName} min-h-[90px] py-2`}
                  maxLength={200}
                  ref={bioRef}
                  name="bio"
                  onChange={(event) => setBio(event.currentTarget.value)}
                  required
                  value={bio}
                />
                <span
                  className="text-label font-normal text-muted"
                  id={bioCountId}
                >
                  {bio.trim().length}/200
                </span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-label font-semibold text-ink">
                  <span>
                    Monthly budget (PKR){" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <input
                    className={inputClassName}
                    inputMode="numeric"
                    name="budget"
                    onChange={(event) => setBudget(event.currentTarget.value)}
                    value={budget}
                  />
                </label>
                <label className="grid gap-1 text-label font-semibold text-ink">
                  <span>
                    Move-in date{" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <input
                    className={inputClassName}
                    name="moveIn"
                    onChange={(event) => setMoveIn(event.currentTarget.value)}
                    type="date"
                    value={moveIn}
                  />
                </label>
              </div>
              <button
                className={`${primaryButtonClassName} justify-self-start`}
                disabled={isBusy}
                type="submit"
              >
                <LoadingLabel loading={isBusy} loadingText="Saving…">{ownPost ? "Update post" : "Publish post"}</LoadingLabel>
              </button>
            </form>
          </section>

          {otherPosts.length === 0 ? (
            <p className="rounded-xl border border-line bg-surface p-6 text-center text-muted">
              No other students have posted here yet.
            </p>
          ) : (
            <ul className="m-0 grid list-none gap-3 p-0">
              {otherPosts.map((post) => (
                <li
                  className="rounded-xl border border-line bg-surface p-4"
                  key={post.id}
                >
                  <p className="m-0 font-semibold text-ink">
                    {post.user.name}
                    {post.user.city ? (
                      <span className="font-normal text-muted">
                        {" "}
                        · {post.user.city}
                      </span>
                    ) : null}
                  </p>
                  <p className="mb-0 mt-2 text-ink">{post.bio}</p>
                  {describePostDetails(post) ? (
                    <p className="mb-0 mt-2 text-label text-muted">
                      {describePostDetails(post)}
                    </p>
                  ) : null}

                  {reportingId === post.id ? (
                    <form
                      className="mt-3 grid gap-2"
                      noValidate
                      onSubmit={(event) => submitReport(event, post)}
                    >
                      <label className="grid gap-1 text-label font-semibold text-ink">
                        <span>What's wrong with this post?</span>
                        <textarea
                          className={`${inputClassName} min-h-[70px] py-2`}
                          maxLength={500}
                          onChange={(event) =>
                            setReason(event.currentTarget.value)
                          }
                          value={reason}
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          className={buttonClassName}
                          disabled={isBusy}
                          type="submit"
                        >
                          <LoadingLabel loading={isBusy} loadingText="Sending…">Send report</LoadingLabel>
                        </button>
                        <button
                          className={buttonClassName}
                          disabled={isBusy}
                          onClick={() => {
                            setReportingId(null);
                            setReason("");
                          }}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      className={`${buttonClassName} mt-3`}
                      disabled={isBusy}
                      onClick={() => {
                        setReportingId(post.id);
                        setReason("");
                        setActionError(null);
                        setNotice(null);
                      }}
                      type="button"
                    >
                      Report
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeRequestError } from "@/lib/request-errors";
import { readApiError } from "./student-data";

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

export type ApiResource<T> = ResourceState<T> & { reload: () => void };

/**
 * Loads one JSON endpoint and validates it with `parse`.
 *
 * Each section of a page owns its own resource, so one failing request shows
 * an error and a retry button in that section while everything else stays
 * usable. Pass `null` as the url to skip loading (for example while signed
 * out); the state then stays "loading".
 */
export function useApiResource<T>(
  url: string | null,
  parse: (payload: unknown) => T | null,
  failureMessage: string,
): ApiResource<T> {
  const [state, setState] = useState<ResourceState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  // The parser and message are read through refs so callers can pass inline
  // functions without restarting the request on every render.
  const parseRef = useRef(parse);
  const messageRef = useRef(failureMessage);
  useEffect(() => {
    parseRef.current = parse;
    messageRef.current = failureMessage;
  });

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setState({ status: "loading" });

    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(readApiError(payload) ?? messageRef.current);
        }
        const data = parseRef.current(payload);
        if (data === null) throw new Error(messageRef.current);
        if (!controller.signal.aborted) setState({ status: "ready", data });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: describeRequestError(cause, messageRef.current) });
      });

    return () => controller.abort();
  }, [url, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { ...state, reload };
}

"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientYear = () => String(new Date().getFullYear());

/**
 * The footer is rendered on the server, and a prerendered page keeps the year it was
 * built in. The server's year is passed in and used for the first render, so hydration
 * matches; the browser then switches to the real current year without a mismatch warning.
 */
export function CopyrightYear({ serverYear }: { serverYear: number }) {
  return useSyncExternalStore(subscribe, getClientYear, () => String(serverYear));
}

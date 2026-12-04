"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/**
 * App-wide Motion settings. `reducedMotion="user"` makes every Motion animation follow the
 * visitor's "reduce motion" setting: transform and layout animations are skipped while
 * opacity changes still play. A client component so the root layout can stay a server one.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

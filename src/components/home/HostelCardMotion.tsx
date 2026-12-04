"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

/**
 * Hover, press and image-zoom behaviour shared by every hostel card. Only `transform` is
 * animated, in under 200ms: the card lifts 4px on hover, shrinks to 98% while pressed, and
 * the photo zooms to 103% inside its clipping frame. Hover is ignored on touch screens by
 * Motion itself, and reduced-motion visitors get none of it (see MotionProvider).
 */
const cardVariants = {
  rest: { y: 0 },
  hover: { y: -4 },
};

const imageVariants = {
  rest: { scale: 1 },
  hover: { scale: 1.03 },
};

const cardTransition = { duration: 0.18, ease: [0.16, 1, 0.3, 1] } as const;

/** The `<article>` of a card: lifts on hover and passes "hover" down to the photo. */
export function HostelCardMotion({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.article
      className={className}
      initial="rest"
      transition={cardTransition}
      variants={cardVariants}
      whileHover="hover"
    >
      {children}
    </motion.article>
  );
}

/** Wraps a card's link so pressing it gives tactile feedback. */
export function HostelCardPress({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      transition={{ duration: 0.12 }}
      whileTap={{ scale: 0.98 }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Fills the (overflow-hidden) image box and scales the photo inside it. Must sit inside a
 * `HostelCardMotion`, whose hover state it follows.
 */
export function HostelCardImageZoom({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="absolute inset-0"
      transition={cardTransition}
      variants={imageVariants}
    >
      {children}
    </motion.div>
  );
}

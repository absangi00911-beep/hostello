"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  GraduationCap,
  Minus,
  Plus,
} from "@/components/icons/HostelloIcons";

interface SearchStudentPickerProps {
  count: number;
  onChange: (count: number) => void;
  onDone: () => void;
}

const stepButtonClassName =
  "grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06)] transition-[background-color,border-color,box-shadow] duration-150 enabled:hover:border-line-strong enabled:hover:bg-surface-muted active:bg-line active:shadow-none disabled:shadow-none disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2! focus-visible:outline-brand! btn-secondary";

const countVariants = {
  enter: (direction: 1 | -1) => ({ opacity: 0, y: 10 * direction }),
  center: { opacity: 1, y: 0 },
  exit: (direction: 1 | -1) => ({ opacity: 0, y: -10 * direction }),
};

export function SearchStudentPicker({
  count,
  onChange,
  onDone,
}: SearchStudentPickerProps) {
  // Which way the number last moved, so it slides up when it grows and down when it shrinks.
  const [direction, setDirection] = useState<1 | -1>(1);

  function step(next: number) {
    setDirection(next > count ? 1 : -1);
    onChange(next);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-surface-muted text-ink">
            <GraduationCap aria-hidden="true" size={19} />
          </span>
          <span>
            <span className="block text-label font-semibold text-ink">Students</span>
            <span className="mt-1 block text-meta text-muted">
              Looking for a monthly stay
            </span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            aria-label="Decrease students"
            className={stepButtonClassName}
            disabled={count <= 1}
            onClick={() => step(Math.max(1, count - 1))}
            transition={{ duration: 0.12 }}
            type="button"
            whileTap={{ scale: 0.9 }}
          >
            <Minus aria-hidden="true" size={15} />
          </motion.button>
          <span
            aria-live="polite"
            className="relative grid h-6 w-5 place-items-center overflow-hidden text-center text-label font-medium"
          >
            <AnimatePresence custom={direction} initial={false} mode="popLayout">
              <motion.span
                animate="center"
                custom={direction}
                exit="exit"
                initial="enter"
                key={count}
                transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                variants={countVariants}
              >
                {count}
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.button
            aria-label="Increase students"
            className={stepButtonClassName}
            disabled={count >= 8}
            onClick={() => step(Math.min(8, count + 1))}
            transition={{ duration: 0.12 }}
            type="button"
            whileTap={{ scale: 0.9 }}
          >
            <Plus aria-hidden="true" size={15} />
          </motion.button>
        </div>
      </div>
      <p className="mt-3 mb-4 text-meta text-muted">Search for 1-8 students.</p>
      <button
        className="ml-auto block min-h-11 rounded-lg border-0 bg-brand px-4 text-label font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:outline-2! focus-visible:outline-brand focus-visible:outline-offset-2!"
        onClick={onDone}
        type="button"
      >
        Done
      </button>
    </div>
  );
}

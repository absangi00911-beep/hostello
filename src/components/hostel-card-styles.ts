// The photo itself has no hover effect of its own: the card zooms it with Motion
// (see HostelCardMotion), a transform, instead of dimming it with a filter.
export const hostelCardImageClassName = "hostel-card-photo object-cover";

/**
 * Column widths of a home-page city row, shared by the real carousel and its skeleton so
 * they stay box for box. `--k` is how many whole cards sit beside a 0.1-card peek of the
 * next one. It steps up with the viewport, so a card stays between about 185px and 240px
 * wide instead of shrinking to 120px just past 1100px. Below 1101px the tablet and phone
 * widths set on the row take over.
 */
export const hostelRowColumnsClassName =
  "[--k:4] min-[1160px]:[--k:5] min-[1360px]:[--k:6] min-[1560px]:[--k:7] auto-cols-[calc((100%_-_var(--k)*14px)/(var(--k)_+_0.1))]";

/** A small label laid over a listing photo (who the hostel is for, verified). Opaque enough to read on any photo. */
export const hostelCardChipClassName =
  "z-[1] inline-flex max-w-[calc(100%-3.75rem)] items-center gap-1 rounded-md bg-white/95 px-2 py-[3px] text-meta font-semibold leading-[1.3] text-ink shadow-[0_1px_3px_rgb(15_23_42_/_20%)]";

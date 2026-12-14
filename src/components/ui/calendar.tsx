"use client";

import * as React from "react";
import { DayPicker, type DayButtonProps } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "@/components/icons/HostelloIcons";
import { cn } from "@/lib/utils";

const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/**
 * Day cell button. Same as react-day-picker's default, plus `aria-pressed` so a selected day
 * reads as a toggle button (as the previous hand-built calendar did).
 */
function CalendarDayButton({ day, modifiers, ...props }: DayButtonProps) {
  void day;
  return (
    <button
      {...props}
      aria-pressed={Boolean(modifiers.selected)}
      className={cn(
        "grid size-(--cell-size) cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-label font-medium text-ink transition-colors duration-150 hover:bg-brand-soft hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        modifiers.selected &&
          "bg-brand text-white hover:bg-brand-dark hover:text-white",
        modifiers.today && !modifiers.selected && "border border-brand",
        modifiers.disabled &&
          "cursor-not-allowed text-muted/45 hover:bg-transparent hover:text-muted/45",
        props.className,
      )}
    />
  );
}

/**
 * shadcn/ui Calendar (new-york) on react-day-picker, restyled with HostelLo tokens. Pass
 * `numberOfMonths`, `disabled`, `selected` and `onSelect` exactly as for `DayPicker`.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = false,
  components,
  labels,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      className={cn("w-fit", className)}
      classNames={{
        root: "relative w-fit [--cell-size:--spacing(11)]",
        months: "relative flex flex-col gap-6 sm:flex-row sm:gap-8",
        month: "flex w-full flex-col gap-2",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous:
          "grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white p-0 text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        button_next:
          "grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white p-0 text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        month_caption: "flex h-11 items-center justify-center px-12",
        caption_label: "text-label font-semibold text-ink",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday:
          "w-(--cell-size) pb-2 text-center text-label font-medium text-muted",
        week: "mt-1 flex w-full",
        day: "relative size-(--cell-size) p-0 text-center",
        outside: "text-muted/45",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft aria-hidden="true" size={16} />
          ) : (
            <ChevronRight aria-hidden="true" size={16} />
          ),
        DayButton: CalendarDayButton,
        ...components,
      }}
      labels={{
        labelDayButton: (date) => DAY_LABEL_FORMATTER.format(date),
        ...labels,
      }}
      showOutsideDays={showOutsideDays}
      {...props}
    />
  );
}

export { Calendar };

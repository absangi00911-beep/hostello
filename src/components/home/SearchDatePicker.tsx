"use client";

import { useState, type KeyboardEvent } from "react";
import { Calendar } from "@/components/ui/calendar";

interface SearchDatePickerProps {
  selectedDate: string;
  onSelect: (date: string) => void;
  /** Months shown side by side in the Dates tab: 2 in the desktop popover, 1 on a phone. */
  months?: 1 | 2;
}

type DateMode = "dates" | "flexible";

// On a short laptop window (about 650px of page height) the two-month popover is taller than
// the room under the search bar, so its last week hid behind an inner scroll. Slightly smaller
// day cells there keep the whole calendar in view; taller windows keep the 44px cells.
const COMPACT_CELLS = "[@media(max-height:740px)]:[--cell-size:--spacing(9)]";

const MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

function toDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** "YYYY-MM-DD" as a local date, or undefined when nothing is selected. */
function fromDateKey(value: string): Date | undefined {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : undefined;
}

export function SearchDatePicker({
  selectedDate,
  onSelect,
  months = 2,
}: SearchDatePickerProps) {
  const [mode, setMode] = useState<DateMode>("dates");
  const [flexibleMonth, setFlexibleMonth] = useState<Date | null>(null);
  const currentMonth = startOfMonth(new Date());
  const today = startOfToday();
  const selected = fromDateKey(selectedDate);

  function selectDay(date: Date) {
    onSelect(toDateKey(date));
  }

  function handleModeKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    option: DateMode,
  ) {
    let nextMode: DateMode | null = null;

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      nextMode = option === "dates" ? "flexible" : "dates";
    } else if (event.key === "Home") {
      nextMode = "dates";
    } else if (event.key === "End") {
      nextMode = "flexible";
    }

    if (!nextMode) return;

    event.preventDefault();
    setMode(nextMode);
    document.getElementById(`search-date-${nextMode}-tab`)?.focus();
  }

  return (
    <div>
      <div
        aria-label="Date selection mode"
        className="mb-5 flex w-fit gap-1 rounded-xl bg-surface-muted p-1 [@media(max-height:740px)]:mb-3"
        role="tablist"
      >
        {(["dates", "flexible"] as const).map((option) => (
          <button
            aria-selected={mode === option}
            aria-controls={`search-date-${option}-panel`}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-0 px-4 text-label font-medium text-muted transition-colors hover:text-ink aria-selected:bg-white aria-selected:text-brand-dark aria-selected:shadow-[0_1px_3px_rgb(15_23_42_/_12%)] focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-2!"
            id={`search-date-${option}-tab`}
            key={option}
            onClick={() => setMode(option)}
            onKeyDown={(event) => handleModeKeyDown(event, option)}
            role="tab"
            tabIndex={mode === option ? 0 : -1}
            type="button"
          >
            {option === "dates" ? "Calendar" : "By month"}
          </button>
        ))}
      </div>

      <div
        aria-labelledby="search-date-dates-tab"
        hidden={mode !== "dates"}
        id="search-date-dates-panel"
        role="tabpanel"
      >
        {mode === "dates" ? (
          <>
            <p className="mb-3 text-label font-semibold text-ink [@media(max-height:740px)]:mb-2">
              Choose a date
            </p>
            <Calendar
              className={COMPACT_CELLS}
              defaultMonth={selected ?? today}
              disabled={{ before: today }}
              mode="single"
              numberOfMonths={months}
              onSelect={selectDay}
              required
              selected={selected}
            />
          </>
        ) : null}
      </div>
      <div
        aria-labelledby="search-date-flexible-tab"
        hidden={mode !== "flexible"}
        id="search-date-flexible-panel"
        role="tabpanel"
      >
        {mode === "flexible" ? (
          <>
            <p className="mb-3 text-label font-semibold text-ink [@media(max-height:740px)]:mb-2">
              {flexibleMonth
                ? `Choose a move-in day in ${MONTH_FORMATTER.format(flexibleMonth)}`
                : "Choose a month"}
            </p>
            {!flexibleMonth ? (
              <div
                aria-label="Choose a flexible month"
                className="grid grid-cols-3 gap-2 [@media(max-width:520px)]:grid-cols-2"
              >
                {Array.from({ length: 6 }, (_, index) => {
                  const month = new Date(
                    currentMonth.getFullYear(),
                    currentMonth.getMonth() + index,
                    1,
                  );
                  return (
                    <button
                      className="min-h-12 cursor-pointer rounded-xl border border-line bg-white px-4 text-left text-label font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-dark focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-2! btn-secondary"
                      key={toDateKey(month)}
                      onClick={() => setFlexibleMonth(month)}
                      type="button"
                    >
                      {MONTH_FORMATTER.format(month)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <button
                  className="mb-3 min-h-11 cursor-pointer rounded-lg border border-line bg-white px-3 text-label font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-dark focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-2! btn-secondary"
                  onClick={() => setFlexibleMonth(null)}
                  type="button"
                >
                  Change month
                </button>
                <Calendar
                  className={COMPACT_CELLS}
                  disabled={{ before: today }}
                  hideNavigation
                  mode="single"
                  month={flexibleMonth}
                  onSelect={selectDay}
                  required
                  selected={selected}
                />
              </div>
            )}
            <p className="mt-4 text-meta leading-5 text-muted">
              Choose one exact move-in day. Availability is checked for that
              day.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

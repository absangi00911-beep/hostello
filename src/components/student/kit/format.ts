/**
 * Date and number helpers shared by the student pages.
 *
 * Booking dates are stored as UTC midnights, so every calendar comparison here
 * is done on UTC days. That keeps "in 3 days" identical for a student in
 * Lahore and one travelling abroad, and it matches the dates the booking
 * emails and owner screens show.
 */

const DAY_MS = 86_400_000;

const fullDate = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const monthYear = new Intl.DateTimeFormat("en-PK", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(iso: string): string {
  return fullDate.format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return shortDate.format(new Date(iso));
}

export function formatMonthYear(iso: string): string {
  return monthYear.format(new Date(iso));
}

/** "2 Nov – 2 Dec 2026", dropping the first year when both dates share it. */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const first = sameYear ? shortDate.format(start) : fullDate.format(start);
  return `${first} – ${fullDate.format(end)}`;
}

export function formatPkr(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
}

function startOfUtcDay(ms: number): number {
  return Math.floor(ms / DAY_MS) * DAY_MS;
}

/** Whole UTC days from `now` until `iso`. Negative when `iso` is in the past. */
export function daysUntil(iso: string, now: number): number {
  return Math.round((startOfUtcDay(Date.parse(iso)) - startOfUtcDay(now)) / DAY_MS);
}

/** Time since a timestamp, in the shortest readable form. */
export function formatRelativeTime(iso: string, now: number): string {
  const diff = Math.max(0, now - Date.parse(iso));
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return formatDate(iso);
}

export function greetingFor(now: Date, timeZone = "Asia/Karachi"): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    }).format(now),
  );
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "H"
  );
}

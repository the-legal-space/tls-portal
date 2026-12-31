// Times are stored in UTC and always shown in Lagos time.
const LAGOS = "Africa/Lagos";
const DAY = 86_400_000;

/** Today in Lagos as YYYY-MM-DD. */
export function lagosToday(now = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LAGOS }).format(now);
}

/** Whole days from today to a court date. Negative means it has passed. */
export function daysUntil(courtDate: string, now = Date.now()) {
  return Math.round((Date.parse(courtDate) - Date.parse(lagosToday(now))) / DAY);
}

export function daysSince(iso: string, now = Date.now()) {
  return -daysUntil(lagosToday(Date.parse(iso)), now);
}

export function addDays(day: string, days: number) {
  return new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);
}

/** 4 March 2027 */
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: LAGOS,
  }).format(new Date(value));
}

/** December 2026, from 2026-12 */
export function formatMonth(month: string) {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: LAGOS }).format(new Date(`${month}-01`));
}

/** 2026-12 plus 1 is 2027-01 */
export function addMonths(month: string, count: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + count, 1)).toISOString().slice(0, 7);
}

/** Thursday */
export function formatWeekday(value: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: LAGOS }).format(new Date(value));
}

/** 2:30 pm */
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "numeric", minute: "2-digit", hour12: true, timeZone: LAGOS,
  }).format(new Date(iso));
}

export function agoLabel(iso: string, now = Date.now()) {
  const days = daysSince(iso, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

export function untilLabel(courtDate: string, now = Date.now()) {
  const days = daysUntil(courtDate, now);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

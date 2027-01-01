// Times are stored in UTC and always shown in Lagos time.
const LAGOS = "Africa/Lagos";
const DAY = 86_400_000;

// Made once. Making one is slow, and these run many times on every page.
const day = new Intl.DateTimeFormat("en-CA", { timeZone: LAGOS });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: LAGOS });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: LAGOS });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: LAGOS });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: LAGOS });

/** Today in Lagos as YYYY-MM-DD. */
export function lagosToday(now = Date.now()) {
  return day.format(now);
}

/** Whole days from today to a court date. Negative means it has passed. */
export function daysUntil(courtDate: string, now = Date.now()) {
  return Math.round((Date.parse(courtDate) - Date.parse(lagosToday(now))) / DAY);
}

export function daysSince(iso: string, now = Date.now()) {
  return -daysUntil(lagosToday(Date.parse(iso)), now);
}

export function addDays(from: string, days: number) {
  return new Date(Date.parse(from) + days * DAY).toISOString().slice(0, 10);
}

/** A day that exists, as YYYY-MM-DD. The browser would turn 31 February into 3 March. */
export function isRealDay(value: string) {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** 4 March 2027 */
export function formatDate(value: string) {
  return fullDate.format(new Date(value));
}

/** December 2026, from 2026-12 */
export function formatMonth(month: string) {
  return monthYear.format(new Date(`${month}-01`));
}

/** 2026-12 plus 1 is 2027-01 */
export function addMonths(month: string, count: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + count, 1)).toISOString().slice(0, 7);
}

/** 2027-01-31 plus 1 is 2027-02-28: the last day when a month is too short. */
export function addMonthsToDay(from: string, count: number) {
  const month = addMonths(from.slice(0, 7), count);
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const same = `${month}-${from.slice(8)}`;
  return same < last ? same : last;
}

/** Thursday */
export function formatWeekday(value: string) {
  return weekday.format(new Date(value));
}

/** 2:30 pm */
export function formatTime(iso: string) {
  return clock.format(new Date(iso));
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

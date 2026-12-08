// Average frost dates for Georgetown, OH (zone 6b). Months are zero-based.
export const LAST_FROST = { month: 3, day: 25 }; // Apr 25
export const FIRST_FROST = { month: 9, day: 26 }; // Oct 26
export const FRIDAY = 5;
const MS_PER_DAY = 86_400_000;

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

export function diffDays(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / MS_PER_DAY);
}

export function lastFrost(year: number): Date {
  return new Date(year, LAST_FROST.month, LAST_FROST.day);
}

export function firstFrost(year: number): Date {
  return new Date(year, FIRST_FROST.month, FIRST_FROST.day);
}

export function sameDay(a: Date, b: Date): boolean {
  return diffDays(a, b) === 0;
}

/** Friday of the weekend a date belongs to (nearest Friday). */
export function nearestFriday(input: Date): Date {
  const date = startOfDay(input);
  const day = date.getDay();
  const forward = (FRIDAY - day + 7) % 7;
  const backward = (day - FRIDAY + 7) % 7;
  if (forward === 0) return date;
  return forward < backward ? addDays(date, forward) : addDays(date, -backward);
}

/** This Friday if today is Friday, else the next one. */
export function upcomingFriday(input: Date): Date {
  const today = startOfDay(input);
  return addDays(today, (FRIDAY - today.getDay() + 7) % 7);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function shortDate(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function longDate(d: Date): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(d);
}

/** "Nov 27 to Nov 29" for the weekend that starts on the given Friday. */
export function weekendRange(friday: Date): string {
  return `${shortDate(friday)} to ${shortDate(addDays(friday, 2))}`;
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export type FrostInfo = {
  kind: 'last' | 'first';
  daysUntil: number;
  target: Date;
};

/** Which frost the countdown points at, and how far away it is. */
export function frostCountdown(today: Date): FrostInfo {
  const t = startOfDay(today);
  const year = t.getFullYear();
  const last = lastFrost(year);
  const first = firstFrost(year);
  if (t <= last) return { kind: 'last', target: last, daysUntil: diffDays(last, t) };
  if (t < first) return { kind: 'first', target: first, daysUntil: diffDays(first, t) };
  const next = lastFrost(year + 1);
  return { kind: 'last', target: next, daysUntil: diffDays(next, t) };
}

export function weeksAndDays(days: number): string {
  const weeks = Math.floor(days / 7);
  const rest = days % 7;
  return `${pluralize(weeks, 'week')}, ${pluralize(rest, 'day')}`;
}

export function dayOfYear(d: Date): number {
  return diffDays(d, new Date(d.getFullYear(), 0, 1));
}

export function daysInYear(year: number): number {
  return diffDays(new Date(year + 1, 0, 1), new Date(year, 0, 1));
}

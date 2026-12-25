// Calendar-date helpers and the frozen demo clock. Framework-agnostic.
//
// Every Date in the app is a *wall-clock* Date: its local fields (getDate, getHours, ...) hold the
// time as it reads in Waterloo (America/Toronto). Event times are converted once, in events.ts, so
// views can use plain local getters and never think about time zones.

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Midnight of `d`'s calendar day. */
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Calendar-day arithmetic (DST-safe: it moves the date, not a number of milliseconds). */
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** The Monday that starts `d`'s week (weeks run Monday to Sunday). */
export const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const firstOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/** "YYYY-MM-DD", the format used in URLs (`/calendar?date=`). */
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Parses "YYYY-MM-DD"; returns null for anything else. */
export function fromDateKey(k: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return dateKey(d) === k ? d : null;
}
export const sameDay = (a: Date, b: Date) => dateKey(a) === dateKey(b);

/** The seven days of the Monday-start week containing `d`. */
export const weekOf = (d: Date) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(d), i));

/** Whole Monday-start weeks covering `d`'s month (35 or 42 cells; includes spill-over days). */
export function monthGrid(d: Date): Date[] {
  const first = firstOfMonth(d);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const start = addDays(first, -lead);
  return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => addDays(start, i));
}

/* ---------- the demo clock ----------
   TODAY follows the visitor's real calendar day; NOW is frozen at 4:40 PM today so "Tonight" always has
   something ahead. Computed once per page load. Display-only: read these in client components. */
const REAL = new Date();
export const TODAY = startOfDay(REAL);
export const NOW = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate(), 16, 40);

/* ---------- formatting (prototype copy) ---------- */
/** "4:40 PM", or "4:40" with meridiem = false. */
export function time12(d: Date, meridiem = true) {
  const h = d.getHours() % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  return meridiem ? `${h}:${m} ${d.getHours() < 12 ? "AM" : "PM"}` : `${h}:${m}`;
}
/** "7:00 – 9:00 PM", "11:00 AM – 1:00 PM", or just the start when there's no end. */
export function timeRange(start: Date, end: Date | null) {
  if (!end) return time12(start);
  const sameHalf = start.getHours() < 12 === end.getHours() < 12 && sameDay(start, end);
  return `${time12(start, !sameHalf)} – ${time12(end)}`;
}
/** "Thu Dec 24" */
export const shortDay = (d: Date) => `${DOW[d.getDay()]} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
/** "Thursday, December 24" */
export const longDay = (d: Date) => `${DOW_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
/** "Dec 24" */
export const monthDay = (d: Date) => `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
/** "Sat Dec 26 – Sun 27", "Sat Jan 31 – Sun Feb 1" */
export const dayRange = (a: Date, b: Date) =>
  `${DOW[a.getDay()]} ${monthDay(a)} – ${DOW[b.getDay()]} ${a.getMonth() === b.getMonth() ? b.getDate() : monthDay(b)}`;

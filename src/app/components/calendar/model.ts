// Calendar maths (no React). The data window follows the prototype: this week plus the next two
// (Monday-start), which is where the re-anchored events are densest.
import {
  DOW, MONTHS, NOW, TODAY, addDays, endOf, firstOfMonth, mondayOf, monthDay, sameDay, type UpnextEvent,
} from "@/lib/events";

export const WINDOW_START = mondayOf(TODAY);
export const WINDOW_END = addDays(WINDOW_START, 20);
/** The last day a week view may start on (the window's third Monday). */
export const LAST_START = addDays(WINDOW_START, 14);
/** Phone day strip pages: the window's three weeks. */
export const WINDOW_WEEKS = [WINDOW_START, addDays(WINDOW_START, 7), LAST_START];
/** The months the window touches (one or two); month view steps between them. */
export const WINDOW_MONTHS = [firstOfMonth(WINDOW_START), firstOfMonth(WINDOW_END)].filter(
  (m, i, a) => i === 0 || +m !== +a[0],
);

export const clampStart = (d: Date) => (d < WINDOW_START ? WINDOW_START : d > LAST_START ? LAST_START : d);
/** Week view starts today while `d` is in the coming seven days, otherwise on `d`'s Monday (clamped). */
export const weekStartFor = (d: Date) => (d >= TODAY && d < addDays(TODAY, 7) ? TODAY : clampStart(mondayOf(d)));

/** "Dec 24 – 30", "Dec 28 – Jan 3" */
export function weekLabel(start: Date) {
  const end = addDays(start, 6);
  const m = (d: Date) => MONTHS[d.getMonth()].slice(0, 3);
  return `${m(start)} ${start.getDate()} – ${end.getMonth() !== start.getMonth() ? `${m(end)} ` : ""}${end.getDate()}`;
}
export const monthName = (m: Date) => `${MONTHS[m.getMonth()]} ${m.getFullYear()}`;
/** The month a month or day view shows for `d` (month view snaps to the window). */
export function monthFor(d: Date, snap: boolean) {
  const m = firstOfMonth(d);
  return snap && !WINDOW_MONTHS.some((x) => +x === +m) ? firstOfMonth(TODAY) : m;
}
export const hourLabel = (h: number) => (h === 0 || h === 24 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`);
export const dayName = (d: Date) => (sameDay(d, TODAY) ? "Today" : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]);
export const shortDow = (d: Date) => DOW[d.getDay()];
export const outsideWindow = (d: Date) => d < WINDOW_START || d > WINDOW_END;
export const emptyDayCopy = (d: Date) =>
  outsideWindow(d)
    ? `No events posted for this day. Try a day between ${monthDay(WINDOW_START)} and ${monthDay(WINDOW_END)}.`
    : "Nothing posted for this day yet.";

/* ---------- week filters ---------- */
export const WEEK_FILTERS = [
  ["tonight", "Tonight"], ["Music", "Music"], ["Tech", "Tech"], ["Sports", "Sports"], ["Culture", "Culture"], ["Network", "Networking"],
] as const;
/** Tonight narrows; categories widen (Music + Tech shows both). */
export function matchesFilters(e: UpnextEvent, f: ReadonlySet<string>) {
  if (f.has("tonight") && !(sameDay(e.start, TODAY) && endOf(e) > NOW)) return false;
  const cats = Array.from(f).filter((k) => k !== "tonight");
  return !cats.length || cats.some((k) => e.categories.includes(k));
}

/** Posts with only a date land at midnight with no end: their time wasn't posted. */
export const timeUnknown = (e: UpnextEvent) => !e.end && e.start.getHours() === 0 && e.start.getMinutes() === 0;
/** A day's events with timed ones first (by start), then the ones without a posted time. */
export const timedFirst = (list: UpnextEvent[]) => [...list.filter((e) => !timeUnknown(e)), ...list.filter(timeUnknown)];

/* ---------- day agenda layout ---------- */
export interface Placed { e: UpnextEvent; s: number; f: number; col: number; cols: number; span: number }
const hours = (d: Date) => d.getHours() + d.getMinutes() / 60;

/** Hour span and overlap columns for one day's events (prototype algorithm). */
export function layoutDay(list: UpnextEvent[], day: Date) {
  const items: Placed[] = list.map((e) => {
    const f = endOf(e);
    return { e, s: hours(e.start), f: sameDay(e.start, f) ? hours(f) : 24, col: 0, cols: 1, span: 1 };
  });
  let h0 = Math.min(...items.map((i) => Math.floor(i.s)));
  let h1 = Math.max(...items.map((i) => Math.ceil(i.f)));
  if (sameDay(day, TODAY)) {
    h0 = Math.min(h0, NOW.getHours());
    h1 = Math.max(h1, NOW.getHours() + 1);
  }
  h1 = Math.min(Math.max(h1, h0 + 3), 24);
  // clusters of overlapping events share columns
  const groups: Placed[][] = [];
  let cur: Placed[] = [];
  let curEnd = -1;
  for (const it of items) {
    if (it.s >= curEnd && cur.length) {
      groups.push(cur);
      cur = [];
    }
    cur.push(it);
    curEnd = Math.max(curEnd, it.f);
  }
  if (cur.length) groups.push(cur);
  for (const g of groups) {
    const cols: number[] = [];
    for (const it of g) {
      let c = cols.findIndex((end) => end <= it.s);
      if (c < 0) {
        c = cols.length;
        cols.push(0);
      }
      cols[c] = it.f;
      it.col = c;
    }
    for (const it of g) {
      it.cols = cols.length;
      // widen into free columns to the right, so a lone block isn't a sliver beside empty space
      const free = (c: number) => !g.some((o) => o.col === c && o.s < it.f && o.f > it.s);
      while (it.col + it.span < it.cols && free(it.col + it.span)) it.span++;
    }
  }
  return { items, h0, h1, maxCols: Math.max(1, ...items.map((i) => i.cols)) };
}

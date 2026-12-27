// The events data layer: load /events.json, dedupe, normalise to a view model, and re-anchor the
// dates to the current week. Framework-agnostic (no React); the React hook lives in useEvents.tsx.
import {
  NOW, TODAY, addDays, dateKey, dayRange, mondayOf, sameDay, shortDay,
} from "./dates";

export * from "./dates";

/* ---------- raw shape (public/events.json) ---------- */
export interface RawEvent {
  _id: string;
  url: string; // Instagram shortcode; for WUSA rows, a wusa.ca page URL
  account: string;
  caption?: string | null;
  likes?: number | null;
  display_photo?: string | null;
  event_details: {
    event_name?: string | null;
    event_description?: string | null;
    event_categories?: string[] | null;
    categories?: string[] | null; // WUSA rows use this key
    start_time: number | string; // unix seconds (a few rows hold junk strings)
    end_time?: number | string | null;
    location?: string | null;
  };
}

/* ---------- view model ---------- */
export interface UpnextEvent {
  /** The Instagram shortcode (`url` in the JSON). Use it in `?event=<id>`. */
  id: string;
  title: string;
  description: string;
  /** Title-cased, e.g. "Tech", "Network", "Data Science". */
  categories: string[];
  /** Wall-clock Date in Waterloo time, already shifted to the current weeks. */
  start: Date;
  /** Null when the source end is missing, not after the start, or more than 24 h later. Show the start only. */
  end: Date | null;
  /** Never empty: missing locations read "Location not posted". */
  location: string;
  /** True when `location` is the "not posted" fallback. */
  locationMissing: boolean;
  likes: number;
  /** Instagram handle without "@", e.g. "uwcsclub". Display as `@${account}` (see `handle`). */
  account: string;
  /** "@uwcsclub" */
  handle: string;
  /** Local poster (`/InstagramImages/<id>.jpg`), or the remote WUSA photo for WUSA rows. */
  image: string;
  /** The original post. For WUSA rows this is the wusa.ca event page. */
  instagramUrl: string;
  /** The club's Instagram profile. */
  accountUrl: string;
}

export const NO_LOCATION = "Location not posted";

/* ---------- normalising ---------- */
const TORONTO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
/** Unix seconds → a Date whose local fields read as Waterloo wall time. */
function torontoWall(sec: number): Date {
  const p: Record<string, string> = {};
  for (const x of TORONTO.formatToParts(new Date(sec * 1000))) p[x.type] = x.value;
  return new Date(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', "#39": "'", apos: "'", lt: "<", gt: ">", nbsp: " " };
const decode = (s: string) => s.replace(/&(amp|quot|#39|apos|lt|gt|nbsp);/g, (_, k) => ENTITIES[k]).trim();

const titleCase = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
/** Keeps real category words; drops LLM leftovers like "EVENT CATEGORY NOT FOUND". */
function cleanCategories(list: string[] | null | undefined): string[] {
  const out = (list ?? [])
    .map((c) => String(c).trim())
    .filter((c) => /^[A-Z][A-Z &-]{1,24}$/.test(c) && !/NOT FOUND|^EVENT$/.test(c))
    .map(titleCase);
  return Array.from(new Set(out));
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

/**
 * One entry per Instagram post. Collab posts appear once per collaborating account; the owner is the
 * account that isn't @-tagged in its own caption, so keep that entry. Otherwise keep the first.
 */
export function dedupe(raw: RawEvent[]): RawEvent[] {
  const groups = new Map<string, RawEvent[]>();
  for (const e of raw) {
    const g = groups.get(e.url);
    if (g) g.push(e);
    else groups.set(e.url, [e]);
  }
  return Array.from(groups.values(), (g) => {
    if (g.length === 1) return g[0];
    const tagged = (e: RawEvent) => (e.caption ?? "").toLowerCase().includes(`@${e.account.toLowerCase()}`);
    return g.find((e) => !tagged(e)) ?? g[0];
  });
}

interface Parsed { raw: RawEvent; start: Date; durationSec: number | null }

function parse(e: RawEvent): Parsed | null {
  const st = num(e.event_details?.start_time);
  if (!Number.isFinite(st) || st <= 0) return null;
  const en = num(e.event_details.end_time);
  const dur = Number.isFinite(en) ? en - st : NaN;
  return { raw: e, start: torontoWall(st), durationSec: dur > 0 && dur <= 86400 ? dur : null };
}

/** The Monday-start week holding the most events (ties: the earliest such week). */
export function anchorWeek(starts: Date[]): Date {
  const counts = new Map<string, { monday: Date; n: number }>();
  for (const s of starts) {
    const m = mondayOf(s);
    const k = dateKey(m);
    const c = counts.get(k);
    if (c) c.n++;
    else counts.set(k, { monday: m, n: 1 });
  }
  let best: { monday: Date; n: number } | null = null;
  for (const c of Array.from(counts.values())) {
    if (!best || c.n > best.n || (c.n === best.n && c.monday < best.monday)) best = c;
  }
  return best ? best.monday : mondayOf(TODAY);
}

export interface EventData {
  events: UpnextEvent[]; // sorted by start
  byId: Map<string, UpnextEvent>;
  /** Monday of the busiest source week (in its original year). */
  anchorMonday: Date;
  /** Whole days added to every event (always a multiple of 7). */
  shiftDays: number;
}

/**
 * Normalises raw rows. Date rule: find the busiest Monday-start week in the data and move every event
 * by the same whole number of weeks so that week becomes this week. Weekdays and Waterloo times survive.
 */
export function normalizeEvents(raw: RawEvent[], today: Date = TODAY): EventData {
  const parsed = dedupe(raw).map(parse).filter((p): p is Parsed => p !== null);
  const anchorMonday = anchorWeek(parsed.map((p) => p.start));
  const thisMonday = mondayOf(today);
  const shiftDays = Math.round((thisMonday.getTime() - anchorMonday.getTime()) / 86_400_000 / 7) * 7;

  const events = parsed.map(({ raw: r, start: s0, durationSec }): UpnextEvent => {
    const d = r.event_details;
    const start = new Date(s0.getFullYear(), s0.getMonth(), s0.getDate() + shiftDays, s0.getHours(), s0.getMinutes());
    const isWusa = r.account === "WUSA";
    const loc = decode(d.location ?? "");
    const locationMissing = !loc || /^(null|none|nan|n\/a|unknown|tba|tbd)$/i.test(loc);
    return {
      id: r.url,
      title: decode(d.event_name ?? "") || "Untitled event",
      description: decode(d.event_description ?? ""),
      categories: cleanCategories(d.event_categories ?? d.categories),
      start,
      end: durationSec ? new Date(start.getTime() + durationSec * 1000) : null,
      location: locationMissing ? NO_LOCATION : loc,
      locationMissing,
      likes: Number(r.likes) || 0,
      account: r.account,
      handle: `@${r.account}`,
      image: isWusa && r.display_photo ? r.display_photo : `/InstagramImages/${r.url}.jpg`,
      instagramUrl: isWusa ? r.url : `https://www.instagram.com/p/${r.url}/`,
      accountUrl: `https://www.instagram.com/${isWusa ? "yourwusa" : r.account}/`,
    };
  });
  events.sort((a, b) => a.start.getTime() - b.start.getTime() || b.likes - a.likes);
  return { events, byId: new Map(events.map((e) => [e.id, e])), anchorMonday, shiftDays };
}

/** Fetches and normalises `/events.json`. Prefer `useEvents()` in components; it caches this. */
export async function loadEvents(url = "/events.json"): Promise<EventData> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load events (${res.status})`);
  return normalizeEvents((await res.json()) as RawEvent[]);
}

/* ---------- queries ---------- */
/**
 * Display-only: a club that posts the same event twice (same account, start and title, ignoring case) shows
 * once. The first is kept, which in `events` order is the most-liked. The JSON is untouched.
 */
export function withoutReposts(events: UpnextEvent[]): UpnextEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const k = `${e.account}|${e.start.getTime()}|${e.title.trim().toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** For past/now/layout only: an event with no end counts as one hour long. */
export const endOf = (e: UpnextEvent) => e.end ?? new Date(e.start.getTime() + 3_600_000);
export const isPast = (e: UpnextEvent, now: Date = NOW) => endOf(e) <= now;
/** Happening right now. With no posted end, an event counts as on for an hour (endOf), matching isPast. */
export const isNow = (e: UpnextEvent, now: Date = NOW) => e.start <= now && endOf(e) > now;

/** Events starting on `day`, by start time. */
export const dayEvents = (events: UpnextEvent[], day: Date) =>
  events.filter((e) => sameDay(e.start, day)).sort((a, b) => a.start.getTime() - b.start.getTime());

/** Today's events that haven't ended by NOW. */
export const tonight = (events: UpnextEvent[]) => dayEvents(events, TODAY).filter((e) => endOf(e) > NOW);

/** Featured: the 4 most-liked events still ahead in the next 7 days. */
export function featured(events: UpnextEvent[], n = 4): UpnextEvent[] {
  const until = addDays(TODAY, 7);
  return events
    .filter((e) => endOf(e) > NOW && e.start < until)
    .sort((a, b) => b.likes - a.likes || a.start.getTime() - b.start.getTime())
    .slice(0, n);
}

export interface HomeGroup {
  key: "tonight" | "tomorrow" | "weekend" | "next";
  /** "Tonight", "Tomorrow", "This weekend", "Early next week" or "Later this week". */
  title: string;
  /** "Thu Dec 24 · 5 left", "Fri Dec 25", "Sat Dec 26 – Sun 27" */
  sub: string;
  days: Date[];
  events: UpnextEvent[];
  /** Tonight only: show the now line; the others prefix rows with the weekday. */
  isToday: boolean;
}

/**
 * Home groups (prototype rule); every day appears once.
 * Tonight is today. Tomorrow is the next day when it's a weekday; a Saturday or Sunday folds into
 * This weekend, which holds what's left of this week's Sat–Sun (Fri: Sat–Sun, Sat: Sun). When that
 * leaves fewer than three groups (Fri, Sat, Sun), the next three days fill the last one, titled
 * "Early next week" if it starts on a Monday, else "Later this week".
 */
export function homeGroups(events: UpnextEvent[]): HomeGroup[] {
  const t = tonight(events);
  const groups: HomeGroup[] = [
    { key: "tonight", title: "Tonight", sub: `${shortDay(TODAY)} · ${t.length} left`, days: [TODAY], events: t, isToday: true },
  ];
  let next = addDays(TODAY, 1);
  const wd = next.getDay();
  if (wd >= 1 && wd <= 5) {
    groups.push({ key: "tomorrow", title: "Tomorrow", sub: shortDay(next), days: [next], events: dayEvents(events, next), isToday: false });
    next = addDays(next, 1);
  }
  const sat = addDays(mondayOf(TODAY), 5);
  const weekend = [sat, addDays(sat, 1)].filter((d) => d >= next);
  if (weekend.length) {
    groups.push({
      key: "weekend", title: "This weekend",
      sub: weekend.length > 1 ? dayRange(weekend[0], weekend[1]) : shortDay(weekend[0]),
      days: weekend, events: weekend.flatMap((d) => dayEvents(events, d)), isToday: false,
    });
    next = addDays(weekend[weekend.length - 1], 1);
  }
  if (groups.length < 3) {
    const days = [0, 1, 2].map((i) => addDays(next, i));
    groups.push({
      key: "next", title: next.getDay() === 1 ? "Early next week" : "Later this week",
      sub: dayRange(days[0], days[2]), days, events: days.flatMap((d) => dayEvents(events, d)), isToday: false,
    });
  }
  return groups;
}

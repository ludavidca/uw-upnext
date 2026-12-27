// Search results for the /search page and the desktop palette: exact matching (lib/search), upcoming
// events only, narrowed by filter chips, grouped by day. Plus highlighting and description excerpts.
import { addDays, dateKey, isPast, mondayOf, sameDay, TODAY, withoutReposts, type UpnextEvent } from "@/lib/events";
import { withoutOldDates } from "@/lib/descriptions";
import { normalize, queryWords, searchEvents } from "@/lib/search";

export const CHIPS: { key: string; label: string }[] = [
  { key: "tonight", label: "Tonight" },
  { key: "weekend", label: "This weekend" },
  { key: "Tech", label: "Tech" },
  { key: "Music", label: "Music" },
  { key: "Sports", label: "Sports" },
  { key: "Culture", label: "Culture" },
  { key: "Design", label: "Design" },
  { key: "Network", label: "Networking" },
  { key: "Wellness", label: "Wellness" },
  { key: "Gaming", label: "Gaming" },
];
export const SUGGESTED_CATS = ["Tech", "Music", "Sports", "Culture", "Design", "Network"];
export const chipLabel = (k: string) => CHIPS.find((c) => c.key === k)?.label ?? k;

const TIME_CHIPS = new Set(["tonight", "weekend"]);
function timeChip(e: UpnextEvent, chip: string) {
  if (chip === "tonight") return sameDay(e.start, TODAY);
  const sat = addDays(mondayOf(TODAY), 5);
  return e.start >= sat && e.start < addDays(sat, 2);
}
/** As in the Calendar's week filters: time chips narrow, categories widen (Music + Tech shows both). */
function chipFilter(e: UpnextEvent, chips: string[]) {
  const cats = chips.filter((c) => !TIME_CHIPS.has(c));
  return chips.every((c) => !TIME_CHIPS.has(c) || timeChip(e, c)) && (!cats.length || cats.some((c) => e.categories.includes(c)));
}

/** The last day of the demo window (this week and the next two), as the prototype shows. */
export const LAST_DAY = addDays(mondayOf(TODAY), 20);
/** Not over yet, and starting inside the demo window. */
export const inWindow = (e: UpnextEvent) => !isPast(e) && e.start < addDays(LAST_DAY, 1);

/** Upcoming events (in the window, reposts dropped) matching every query word, every time chip and any
 *  category chip, soonest first. */
export function searchResults(events: UpnextEvent[], q: string, chips: string[]) {
  const ahead = withoutReposts(events).filter(inWindow);
  const hits = queryWords(q).length ? searchEvents(ahead, q) : ahead;
  return hits.filter((e) => chipFilter(e, chips)).sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function groupByDay(list: UpnextEvent[]) {
  const groups: { key: string; day: Date; events: UpnextEvent[] }[] = [];
  for (const e of list) {
    const k = dateKey(e.start);
    const g = groups[groups.length - 1];
    if (g && g.key === k) g.events.push(e);
    else groups.push({ key: k, day: e.start, events: [e] });
  }
  return groups;
}

/* ---------- highlighting ---------- */
export interface Piece { text: string; hit: boolean }

/** Normalised text with a map back to the original's character offsets. */
function normalizeMapped(text: string) {
  let norm = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const n = normalize(text[i]);
    for (let k = 0; k < n.length; k++) map.push(i);
    norm += n;
  }
  map.push(text.length);
  return { norm, map };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Character ranges where a query word starts a word (the same rule the matcher uses). */
function ranges(text: string, words: string[]) {
  if (!words.length) return [];
  const { norm, map } = normalizeMapped(text);
  const out: [number, number][] = [];
  const sorted = [...words].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(^|[^a-z0-9])(${sorted.map(escape).join("|")})`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(norm))) {
    const s = m.index + m[1].length, e = s + m[2].length;
    out.push([map[s], map[e]]);
    re.lastIndex = e;
  }
  return out;
}

export function highlight(text: string, words: string[]): Piece[] {
  const rs = ranges(text, words);
  if (!rs.length) return [{ text, hit: false }];
  const out: Piece[] = [];
  let at = 0;
  for (const [s, e] of rs) {
    if (s > at) out.push({ text: text.slice(at, s), hit: false });
    out.push({ text: text.slice(s, e), hit: true });
    at = e;
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

/** Up to two short excerpts showing query words that aren't visible in the row's title, handle or place. */
export function excerpts(e: UpnextEvent, words: string[]): string[] {
  const visible = [e.title, e.handle, e.locationMissing ? "" : e.location].join(" ");
  const missing = words.filter((w) => !ranges(visible, [w]).length);
  if (!missing.length) return [];
  const fields = [withoutOldDates(e.description), e.categories.join(" · ")].filter(Boolean);
  const out: string[] = [];
  const used = new Set<string>();
  for (const w of missing) {
    if (out.length >= 2 || out.some((o) => ranges(o, [w]).length)) continue;
    const f = fields.find((x) => !used.has(x) && ranges(x, [w]).length);
    if (!f) continue;
    used.add(f);
    const [s, en] = ranges(f, [w])[0];
    const a = Math.max(0, s - 28), b = Math.min(f.length, en + 44);
    // widen to whole words
    const a2 = a === 0 ? 0 : f.lastIndexOf(" ", a) + 1 || a;
    const b2 = b >= f.length ? f.length : (f.indexOf(" ", b) === -1 ? f.length : f.indexOf(" ", b));
    out.push(`${a2 > 0 ? "…" : ""}${f.slice(a2, b2).trim()}${b2 < f.length ? "…" : ""}`);
  }
  return out;
}

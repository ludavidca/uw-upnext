import type { UpnextEvent } from "./events";

// Exact text search over the loaded events (replaced the vector search; api/vectorEvents stays, unused).
// Every word in the query must start a word somewhere in the event, so "hack" finds "hackathon" but
// "e7" doesn't match inside "the7". Case- and accent-insensitive. Events whose title matches more of the
// words come first, then by start time.

export const normalize = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The query's words, normalised (useful for highlighting matches). */
export const queryWords = (query: string) => normalize(query).split(/\s+/).filter(Boolean);

export interface SearchFields { name: string; rest: string }

/** The generic matcher; `fields` returns the title and the other searchable text of an item. */
export function textMatch<T>(items: T[], query: string, fields: (item: T) => SearchFields, order?: (a: T, b: T) => number): T[] {
  const words = queryWords(query).map((w) => new RegExp(`(^|[^a-z0-9])${escape(w)}`));
  if (words.length === 0) return [];
  return items
    .map((item) => {
      const f = fields(item);
      const name = normalize(f.name);
      const rest = normalize(f.rest);
      if (!words.every((w) => w.test(name) || w.test(rest))) return null;
      return { item, nameHits: words.filter((w) => w.test(name)).length };
    })
    .filter((r): r is { item: T; nameHits: number } => r !== null)
    .sort((a, b) => b.nameHits - a.nameHits || (order ? order(a.item, b.item) : 0))
    .map((r) => r.item);
}

const eventFields = (e: UpnextEvent): SearchFields => ({
  name: e.title,
  rest: [e.description, e.locationMissing ? "" : e.location, e.handle, e.categories.join(" ")].join(" "),
});

/** Searches titles, descriptions, locations, club handles and categories. Results by title hits, then soonest. */
export const searchEvents = (events: UpnextEvent[], query: string) =>
  textMatch(events, query, eventFields, (a, b) => a.start.getTime() - b.start.getTime());

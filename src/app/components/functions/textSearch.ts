import { events } from "../types/eventType";

// Exact text search over the events already loaded from events.json.
// Replaces the vector search (api/vectorEvents), whose embedding provider is gone.
// Every word in the query must start a word somewhere in the event, so "hack" finds "hackathon"
// but "e7" doesn't match inside "the7". Case- and accent-insensitive.

const normalize = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function fieldsOf(e: events) {
  const d = e.event_details;
  return {
    name: normalize(d.event_name ?? ""),
    rest: normalize(
      [d.event_description, d.location, e.account, (d.event_categories ?? []).join(" "), e.caption]
        .filter(Boolean)
        .join(" ")
    ),
  };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function textSearch(all: events[], query: string): events[] {
  const words = normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => new RegExp(`(^|[^a-z0-9])${escape(w)}`));
  if (words.length === 0) return [];

  return all
    .map((e) => {
      const { name, rest } = fieldsOf(e);
      if (!words.every((w) => w.test(name) || w.test(rest))) return null;
      const nameHits = words.filter((w) => w.test(name)).length;
      return { e, nameHits };
    })
    .filter((r): r is { e: events; nameHits: number } => r !== null)
    .sort((a, b) => b.nameHits - a.nameHits || b.e.event_details.start_time - a.e.event_details.start_time)
    .map((r) => r.e);
}

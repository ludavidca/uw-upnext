// URL builders, so every view links the same way. The URL is the state:
//   /                                   Home
//   /calendar?view=day|week|month&date=YYYY-MM-DD   (defaults: week, today)
//   /search?q=...
//   ?event=<id> on any of them opens the event panel (rendered once, in the layout).
import { TODAY, dateKey, fromDateKey } from "./dates";

export type CalendarView = "day" | "week" | "month";
export const CALENDAR_VIEWS: CalendarView[] = ["day", "week", "month"];

export function calendarHref(opts: { view?: CalendarView; date?: Date } = {}) {
  const p = new URLSearchParams();
  if (opts.view) p.set("view", opts.view);
  if (opts.date) p.set("date", dateKey(opts.date));
  const s = p.toString();
  return s ? `/calendar?${s}` : "/calendar";
}

/** Reads `?view=&date=`, falling back to week view of today for missing or invalid values. */
export function parseCalendarParams(params: URLSearchParams | null): { view: CalendarView; date: Date } {
  const v = params?.get("view");
  return {
    view: CALENDAR_VIEWS.includes(v as CalendarView) ? (v as CalendarView) : "week",
    date: fromDateKey(params?.get("date")) ?? TODAY,
  };
}

export const searchHref = (q?: string) => (q && q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");

/** The current URL with `?event=` set (or removed, for id = null). Other params are kept. */
export function eventHref(pathname: string, params: URLSearchParams | null, id: string | null) {
  const p = new URLSearchParams(params?.toString() ?? "");
  if (id) p.set("event", id);
  else p.delete("event");
  const s = p.toString();
  return s ? `${pathname}?${s}` : pathname;
}

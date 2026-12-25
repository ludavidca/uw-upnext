// Club pages: /club/<account>. A club is an Instagram account that posted events (WUSA rows are "WUSA").
import type { UpnextEvent } from "./events";

export const clubHref = (account: string) => `/club/${encodeURIComponent(account)}`;

/** The Instagram profile a club button opens, and how to name it. */
export const clubInstagram = (e: Pick<UpnextEvent, "account" | "accountUrl">) => ({
  url: e.accountUrl,
  name: e.account === "WUSA" ? "@yourwusa" : `@${e.account}`,
});

/** A club's events by start time; case-insensitive on the handle. */
export const clubEvents = (events: UpnextEvent[], account: string) =>
  events.filter((e) => e.account.toLowerCase() === account.toLowerCase());

/* ---------- add to calendar ---------- */
const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
const endFor = (e: UpnextEvent) => e.end ?? new Date(e.start.getTime() + 3_600_000);
const where = (e: UpnextEvent) => (e.locationMissing ? "" : e.location);

export const googleCalendarUrl = (e: UpnextEvent) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${stamp(e.start)}/${stamp(endFor(e))}&ctz=America/Toronto&details=${encodeURIComponent(`${e.description}\n\n${e.instagramUrl}`)}&location=${encodeURIComponent(where(e))}`;

export const outlookCalendarUrl = (e: UpnextEvent) =>
  `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${encodeURIComponent(e.title)}&startdt=${isoLocal(e.start)}&enddt=${isoLocal(endFor(e))}&body=${encodeURIComponent(e.description)}&location=${encodeURIComponent(where(e))}`;

const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** An .ics file (Waterloo wall time) as a data: URL, for Apple Calendar and friends. */
export function icsHref(e: UpnextEvent) {
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UW Upnext//EN", "BEGIN:VEVENT",
    `UID:${e.id.replace(/[^\w-]/g, "")}@uwupnext`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART;TZID=America/Toronto:${stamp(e.start)}`,
    `DTEND;TZID=America/Toronto:${stamp(endFor(e))}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(`${e.description}\n\n${e.instagramUrl}`)}`,
    `LOCATION:${icsText(where(e))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

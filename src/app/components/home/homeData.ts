// Display rules for Home, on top of the data layer's homeGroups(). Display-only: the JSON is untouched.
import { DOW, NOW, TODAY, addDays, sameDay, shortDay, time12, type HomeGroup, type UpnextEvent } from "@/lib/events";

/** Posts with no posted time were parsed as midnight with no end: don't claim "12:00 AM". */
export const timeTBA = (e: UpnextEvent) => !e.end && e.start.getHours() === 0 && e.start.getMinutes() === 0;

/** "Today", "Tomorrow" or "Mon Dec 28". */
export const dayWord = (d: Date) => (sameDay(d, TODAY) ? "Today" : sameDay(d, addDays(TODAY, 1)) ? "Tomorrow" : shortDay(d));

/** "Today · 5:00 PM", "Mon Dec 28 · Time TBA" (day first, everywhere). */
export const whenText = (e: UpnextEvent) => `${dayWord(e.start)} · ${timeTBA(e) ? "Time TBA" : time12(e.start)}`;

export { DOW, NOW };

/** Rows shown per group before "+N more". */
export const GROUP_CAP = 6;

/**
 * Per group: drop repeat posts (same account, start and title, ignoring case), and move time-TBA posts to
 * the end of their day so real times lead.
 */
export function tidyGroups(groups: HomeGroup[]): HomeGroup[] {
  return groups.map((g) => {
    const seen = new Set<string>();
    const unique = g.events.filter((e) => {
      const k = `${e.account}|${e.start.getTime()}|${e.title.trim().toLowerCase()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const events = g.days.flatMap((d) => {
      const day = unique.filter((e) => sameDay(e.start, d));
      return [...day.filter((e) => !timeTBA(e)), ...day.filter(timeTBA)];
    });
    return { ...g, events };
  });
}

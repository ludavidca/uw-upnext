"use client";
// Pieces shared by the three calendar views: the header row, arrow buttons, event tiles/rows and the now line.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DOW, MONTHS, NOW, TODAY, isNow, isPast, sameDay, time12, type UpnextEvent } from "@/lib/events";
import type { CalendarView } from "@/lib/routes";
import Icon from "../shell/Icon";
import CalMedia from "./CalMedia";
import Segmented from "./Segmented";
import { navTypes, type CalMotion } from "./transitions";
import { timeUnknown } from "./model";

/** Links to an event: `?event=<id>` on the current calendar URL (the shell opens the panel). */
export type OpenHref = (id: string) => string;

export function CalHead({ view, date, title, back, arrows }: {
  view: CalendarView; date: Date | null; title: ReactNode; back?: ReactNode; arrows?: ReactNode;
}) {
  return (
    <div className="cal-head">
      <div className="cal-title">
        {back}
        <h1 id="cal-h">{title}</h1>
        {arrows && <span className="cal-arrows">{arrows}</span>}
      </div>
      <Segmented view={view} date={date} />
    </div>
  );
}

/** An arrow link, or a disabled button at the edge of the data window. */
export function Arrow({ dir, href, label, motion }: { dir: "left" | "right"; href: string | null; label: string; motion?: CalMotion }) {
  if (!href)
    return (
      <button type="button" className="cal-iconbtn" disabled aria-label={label}>
        <Icon name={dir} />
      </button>
    );
  return (
    <Link className="cal-iconbtn" href={href} aria-label={label} transitionTypes={navTypes(motion ?? (dir === "left" ? "back" : "fwd"))}>
      <Icon name={dir} />
    </Link>
  );
}

export const CLOCK_NOTE = `Demo clock: always ${time12(NOW)} today, so tonight has events ahead`;

export function NowLine() {
  return (
    <div className="cal-nowline" role="note" aria-label={`Now, ${time12(NOW)}`} title={CLOCK_NOTE}>
      <span>Now · {time12(NOW)}</span>
    </div>
  );
}

/** Renders `list`, with the now line before the first event still ahead (today only). */
export function withNow(list: UpnextEvent[], render: (e: UpnextEvent, i: number) => ReactNode, isToday: boolean) {
  if (!isToday) return list.map(render);
  const out: ReactNode[] = [];
  let placed = false;
  list.forEach((e, i) => {
    if (!placed && e.start > NOW) {
      out.push(<NowLine key="now" />);
      placed = true;
    }
    out.push(render(e, i));
  });
  if (!placed) out.push(<NowLine key="now" />);
  return out;
}

/** "7:00 PM", or "Time not posted" for date-only posts. */
export const startLabel = (e: UpnextEvent) => (timeUnknown(e) ? "Time not posted" : time12(e.start));

const cls = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Tile({ e, href, sel, i }: { e: UpnextEvent; href: string; sel: boolean; i: number }) {
  return (
    <Link href={href} scroll={false} className={cls("cal-tile", isPast(e) && "past", sel && "sel")} data-id={e.id} style={{ "--i": i } as CSSProperties}>
      <CalMedia e={e} />
      <div className="cal-tb">
        <div className="cal-tt">{startLabel(e)}</div>
        <div className="cal-tn">{e.title}</div>
        <div className="cal-tp">{e.location}</div>
      </div>
    </Link>
  );
}

export function Row({ e, href, sel }: { e: UpnextEvent; href: string; sel: boolean }) {
  const when = sameDay(e.start, TODAY) ? "Today" : `${DOW[e.start.getDay()]} ${MONTHS[e.start.getMonth()].slice(0, 3)} ${e.start.getDate()}`;
  return (
    <div className={cls("cal-row", sel && "sel")} data-id={e.id}>
      <Link href={href} scroll={false} className="cal-row-link">
        <CalMedia e={e} className="thumb" />
        <div className="cal-row-main">
          <div className="cal-row-time tabular">
            {when} · {startLabel(e)}
            {isNow(e) ? " · now" : ""}
          </div>
          <div className="cal-row-title">{e.title}</div>
          <div className="cal-row-sub">
            {e.handle} · {e.location}
          </div>
        </div>
      </Link>
    </div>
  );
}

export { cls };

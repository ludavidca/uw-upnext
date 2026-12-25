"use client";
// Day: an hourly agenda (overlapping events share columns), the now line on today, a mini month on
// desktop and a three-week day strip on phones.
import Link from "next/link";
import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import {
  DOW, MONTHS, NOW, TODAY, addDays, dayEvents, isPast, longDay, mondayOf, monthGrid, sameDay, time12, timeRange,
  type UpnextEvent,
} from "@/lib/events";
import { calendarHref } from "@/lib/routes";
import Icon from "../shell/Icon";
import { WINDOW_WEEKS, dayName, emptyDayCopy, hourLabel, layoutDay, monthFor, monthName, timeUnknown } from "./model";
import { Arrow, CLOCK_NOTE, CalHead, Row, cls, withNow, type OpenHref } from "./parts";
import { navTypes } from "./transitions";

const dayHref = (d: Date) => calendarHref({ view: "day", date: d });

const PHONE = "(max-width: 899px)";
const subscribePhone = (cb: () => void) => {
  const mq = matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const usePhone = () => useSyncExternalStore(subscribePhone, () => matchMedia(PHONE).matches, () => false);

function Agenda({ day, list, openHref, selId }: { day: Date; list: UpnextEvent[]; openHref: OpenHref; selId: string | null }) {
  const phone = usePhone();
  if (!list.length) return <p className="cal-emptyday">{emptyDayCopy(day)}</p>;
  const timed = list.filter((e) => !timeUnknown(e));
  const untimed = list.filter(timeUnknown);
  const strip = untimed.length > 0 && (
    <div className="cal-untimed">
      <div className="cal-untimed-h">Time not posted</div>
      <div className="cal-untimed-list">
        {untimed.map((e) => <Row key={e.id} e={e} href={openHref(e.id)} sel={e.id === selId} />)}
      </div>
    </div>
  );
  if (!timed.length) return strip;
  const layout = layoutDay(timed, day);
  // more than two side-by-side columns won't fit a phone: list the day in time order instead
  if (phone && layout.maxCols > 2)
    return (
      <>
        {strip}
        <div className="cal-daylist">
          {withNow(timed, (e) => <Row key={e.id} e={e} href={openHref(e.id)} sel={e.id === selId} />, sameDay(day, TODAY))}
        </div>
      </>
    );
  const { items, h0, h1 } = layout;
  const hrs = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const nowH = NOW.getHours() + NOW.getMinutes() / 60;
  return (
    <>
    {strip}
    <div className="cal-agenda" style={{ "--span": h1 - h0 } as CSSProperties}>
      {hrs.map((h) => (
        <div key={h} className="cal-hr">
          <span>{hourLabel(h)}</span>
        </div>
      ))}
      <div className="cal-blocks">
        {items.map((it, i) => {
          const { e } = it;
          const span = Math.min(it.f, h1) - it.s;
          const w = 100 / it.cols;
          const overnight = !!e.end && !sameDay(e.start, e.end);
          return (
            <Link
              key={e.id}
              href={openHref(e.id)}
              scroll={false}
              data-id={e.id}
              className={cls("cal-blk", isPast(e) && "past", e.id === selId && "sel")}
              style={{
                "--i": Math.min(i, 10),
                top: `calc(${it.s - h0} * var(--hpx))`,
                height: `max(calc(${span} * var(--hpx) - 3px), 40px)`,
                left: `calc(${it.col * w}% + 2px)`,
                width: `calc(${it.span * w}% - 4px)`,
              } as CSSProperties}
            >
              <b>{e.title}</b>
              <span className="tabular cal-blk-time">{timeRange(e.start, e.end)}</span>
              {span >= 1 && <span>{e.location}</span>}
              {overnight && e.end && <span className="cal-cont">Continues until {time12(e.end)}</span>}
            </Link>
          );
        })}
      </div>
      {sameDay(day, TODAY) && (
        <div className="cal-nowl" style={{ top: `calc(${nowH - h0} * var(--hpx))` }} role="note" aria-label={`Now, ${time12(NOW)}`} title={CLOCK_NOTE} />
      )}
    </div>
    </>
  );
}

function MiniMonth({ day, events }: { day: Date; events: UpnextEvent[] }) {
  const M = monthFor(day, false);
  return (
    <aside className="cal-minimonth" aria-label={`${monthName(M)} days`}>
      <div className="cal-mm-h">{monthName(M)}</div>
      <div className="cal-mgrid">
        {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
          <div key={i} className="cal-mdow" aria-hidden="true">{x}</div>
        ))}
        {monthGrid(M).map((c) => (
          <Link
            key={+c}
            href={dayHref(c)}
            transitionTypes={navTypes(c < day ? "back" : "fwd")}
            aria-label={longDay(c)}
            aria-current={sameDay(c, day) ? "date" : undefined}
            className={cls(c.getMonth() !== M.getMonth() && "out", dayEvents(events, c).length > 0 && "has", sameDay(c, TODAY) && "today", sameDay(c, day) && "sel")}
          >
            {c.getDate()}
          </Link>
        ))}
      </div>
      <p className="cal-mm-note">Select any event to see details and its original Instagram post.</p>
    </aside>
  );
}

function DayStrip({ day, events }: { day: Date; events: UpnextEvent[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const page = Math.max(0, WINDOW_WEEKS.findIndex((w) => sameDay(w, mondayOf(day))));
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.clientWidth) el.scrollLeft = page * el.clientWidth;
  }, [page]);
  return (
    <div className="cal-strip" ref={ref}>
      {WINDOW_WEEKS.map((w) => (
        <div key={+w} className="cal-wpage">
          {Array.from({ length: 7 }, (_, i) => {
            const c = addDays(w, i);
            const n = dayEvents(events, c).length;
            const sel = sameDay(c, day);
            return (
              <Link
                key={i}
                href={dayHref(c)}
                transitionTypes={navTypes(c < day ? "back" : "fwd")}
                aria-label={longDay(c)}
                aria-current={sel ? "date" : undefined}
                className={cls("cal-dchip", sameDay(c, TODAY) && "today", sel && "sel", c < TODAY && "past")}
              >
                <span className="l">{DOW[c.getDay()][0]}</span>
                <span className="n">{c.getDate()}</span>
                <span className="dots">{Array.from({ length: Math.min(n, 3) }, (_, k) => <i key={k} />)}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function DayView({ date, events, openHref, selId }: { date: Date; events: UpnextEvent[]; openHref: OpenHref; selId: string | null }) {
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  return (
    <>
      <CalHead
        view="day"
        date={date}
        back={
          <Link className="cal-back" href={calendarHref({ view: "month", date })} transitionTypes={navTypes("zout")}>
            <span>
              <Icon name="left" small />
              {MONTHS[date.getMonth()]}
            </span>
          </Link>
        }
        title={
          <>
            {dayName(date)} <span>{MONTHS[date.getMonth()].slice(0, 3)} {date.getDate()}</span>
          </>
        }
        arrows={
          <>
            {!sameDay(date, TODAY) && (
              <Link className="btn btn-quiet cal-btn-sm" href={dayHref(TODAY)} transitionTypes={navTypes(date > TODAY ? "back" : "fwd")}>
                Today
              </Link>
            )}
            <Arrow dir="left" href={dayHref(prev)} label={`Previous day, ${longDay(prev)}`} />
            <Arrow dir="right" href={dayHref(next)} label={`Next day, ${longDay(next)}`} />
          </>
        }
      />
      <DayStrip day={date} events={events} />
      <div className="cal-layout">
        <MiniMonth day={date} events={events} />
        <div>
          <Agenda day={date} list={dayEvents(events, date)} openHref={openHref} selId={selId} />
        </div>
      </div>
    </>
  );
}

"use client";
import Link from "next/link";
import { TODAY, addDays, dayEvents, longDay, sameDay, type UpnextEvent } from "@/lib/events";
import { calendarHref } from "@/lib/routes";
import { LAST_START, WEEK_FILTERS, WINDOW_START, clampStart, matchesFilters, shortDow, timedFirst, weekLabel } from "./model";
import { Arrow, CalHead, Tile, cls, withNow, type OpenHref } from "./parts";
import { navTypes } from "./transitions";

const weekHref = (start: Date) => (sameDay(start, TODAY) ? calendarHref({ view: "week" }) : calendarHref({ view: "week", date: start }));

export default function WeekView({ date, events, openHref, selId, filters, onToggle, onClear }: {
  date: Date; events: UpnextEvent[]; openHref: OpenHref; selId: string | null;
  filters: ReadonlySet<string>; onToggle: (k: string) => void; onClear: () => void;
}) {
  const start = sameDay(date, TODAY) ? TODAY : clampStart(date);
  const atToday = sameDay(start, TODAY);
  const prev = clampStart(addDays(start, -7));
  const next = clampStart(addDays(start, 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const perDay = days.map((d) => {
    const all = timedFirst(dayEvents(events, d));
    return { d, all, list: filters.size ? all.filter((e) => matchesFilters(e, filters)) : all };
  });
  const matching = perDay.reduce((n, x) => n + x.list.length, 0);

  return (
    <>
      <CalHead
        view="week"
        date={start}
        title={weekLabel(start)}
        arrows={
          <>
            {!atToday && (
              <Link className="btn btn-quiet cal-btn-sm" href={weekHref(TODAY)} transitionTypes={navTypes(start > TODAY ? "back" : "fwd")}>
                From today
              </Link>
            )}
            <Arrow dir="left" href={start <= WINDOW_START ? null : weekHref(prev)} label="Earlier days" />
            <Arrow dir="right" href={start >= LAST_START ? null : weekHref(next)} label="Later days" />
          </>
        }
      />
      <div className="cal-wfilters" role="group" aria-label="Filter the week">
        <div className="cal-chips">
          {WEEK_FILTERS.map(([k, label]) => (
            <button key={k} type="button" className="chip" data-cat={k} aria-pressed={filters.has(k)} onClick={() => onToggle(k)}>
              {label}
            </button>
          ))}
          {filters.size > 0 && (
            <button type="button" className="chip cal-chip-clear" onClick={onClear}>
              Clear
            </button>
          )}
        </div>
        {filters.size > 0 && <span className="cal-wf-count" role="status">{matching} matching</span>}
      </div>
      <div className="cal-week" role="list" aria-label={`Seven days from ${longDay(start)}`}>
        {perDay.map(({ d, all, list }, di) => {
          const today = sameDay(d, TODAY);
          return (
            <section key={+d} className={cls("cal-day", today && "today", d < TODAY && "past")} role="listitem" aria-label={longDay(d)}>
              <div className="cal-dh">
                <span className="dow">{today ? "Today" : shortDow(d)}</span>
                <span className="dn">{d.getDate()}</span>
                <span className="dc">{list.length || ""}</span>
              </div>
              {list.length ? (
                withNow(list, (e, i) => <Tile key={e.id} e={e} href={openHref(e.id)} sel={e.id === selId} i={Math.min(di + i, 10)} />, today)
              ) : (
                <div className="cal-emptyday">{all.length ? "No matches" : "Nothing posted yet"}</div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

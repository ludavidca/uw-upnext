"use client";
// Month grid. Desktop: each cell lists up to three events; clicking a cell opens that day (zooming out of
// the cell). Phone: cells show dots; tapping one selects it and lists its events under the grid.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent } from "react";
import { MONTHS, TODAY, firstOfMonth, dayEvents, longDay, monthGrid, sameDay, time12, type UpnextEvent } from "@/lib/events";
import { calendarHref } from "@/lib/routes";
import Icon from "../shell/Icon";
import { WINDOW_MONTHS, WINDOW_START, dayName, monthFor, monthName, timeUnknown, timedFirst } from "./model";
import { Arrow, CalHead, Row, cls, type OpenHref } from "./parts";
import { navTypes, setZoomOrigin } from "./transitions";

const DOWS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const isPhone = () => matchMedia("(max-width: 899px)").matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function MonthView({ date, events, openHref, selId }: { date: Date; events: UpnextEvent[]; openHref: OpenHref; selId: string | null }) {
  const router = useRouter();
  const M = monthFor(date, true);
  const cells = monthGrid(M);
  const mi = WINDOW_MONTHS.findIndex((x) => +x === +M);
  const monthHref = (m: Date | undefined) => (m ? calendarHref({ view: "month", date: m < WINDOW_START ? WINDOW_START : m }) : null);
  const dl = timedFirst(dayEvents(events, date));

  const onCell = (ev: MouseEvent<HTMLAnchorElement>, c: Date) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    if (!isPhone()) {
      setZoomOrigin(ev.currentTarget.parentElement ?? ev.currentTarget);
      return; // the link opens the day view
    }
    ev.preventDefault();
    router.replace(calendarHref({ view: "month", date: c }), { scroll: false });
    requestAnimationFrame(() => {
      const md = document.getElementById("cal-mday");
      if (md && md.getBoundingClientRect().top > innerHeight - 140)
        md.scrollIntoView({ block: "start", behavior: reduced() ? "instant" : "smooth" });
    });
  };

  return (
    <>
      <CalHead
        view="month"
        date={date}
        title={monthName(M)}
        arrows={
          <>
            {+M !== +firstOfMonth(TODAY) && (
              <Link className="btn btn-quiet cal-btn-sm" href={calendarHref({ view: "month" })} transitionTypes={navTypes("back")}>
                Today
              </Link>
            )}
            {WINDOW_MONTHS.length > 1 && (
            <>
              <Arrow dir="left" href={monthHref(WINDOW_MONTHS[mi - 1])} label={mi > 0 ? `Previous month, ${monthName(WINDOW_MONTHS[mi - 1])}` : "Previous month"} />
              <Arrow dir="right" href={monthHref(WINDOW_MONTHS[mi + 1])} label={WINDOW_MONTHS[mi + 1] ? `Next month, ${monthName(WINDOW_MONTHS[mi + 1])}` : "Next month"} />
            </>
            )}
          </>
        }
      />
      <div className="cal-month">
        <div className="cal-mgrid big" role="group" aria-label={monthName(M)}>
          {DOWS.map((d) => (
            <div key={d} className="cal-mdow" aria-hidden="true">{d}</div>
          ))}
          {cells.map((c) => {
            const l = timedFirst(dayEvents(events, c));
            const out = c.getMonth() !== M.getMonth();
            const sel = sameDay(c, date);
            return (
              <div
                key={+c}
                className={cls("cal-mcell", out && "out", sameDay(c, TODAY) && "today", c < TODAY && !out && "past", sel && "sel")}
              >
                <Link
                  className="cal-mcell-link"
                  href={calendarHref({ view: "day", date: c })}
                  transitionTypes={navTypes("zin")}
                  onClick={(ev) => onCell(ev, c)}
                  aria-label={`${longDay(c)}, ${l.length} event${l.length === 1 ? "" : "s"}`}
                  aria-current={sel ? "date" : undefined}
                />
                <span className="n" aria-hidden="true">{c.getDate()}</span>
                <span className="dots" aria-hidden="true">
                  {l.slice(0, 3).map((e) => <i key={e.id} />)}
                </span>
                <span className="cal-mlines">
                  {l.slice(0, 3).map((e) => (
                    <Link key={e.id} href={openHref(e.id)} scroll={false} className={cls("cal-mline", e.id === selId && "sel")} data-id={e.id}>
                      {!timeUnknown(e) && <span className="time">{time12(e.start, false)}{e.start.getHours() < 12 ? "a" : "p"}</span>}
                      {e.title}
                    </Link>
                  ))}
                  {l.length > 3 && <span className="cal-mmore" aria-hidden="true">+{l.length - 3} more</span>}
                </span>
              </div>
            );
          })}
        </div>
        <div className="cal-mday" id="cal-mday" aria-live="polite">
          <div className="cal-mday-h">
            <div className="cal-grouphead">
              {dayName(date)}{" "}
              <span>
                {MONTHS[date.getMonth()].slice(0, 3)} {date.getDate()} · {dl.length} event{dl.length === 1 ? "" : "s"}
              </span>
            </div>
            <Link className="cal-openday" href={calendarHref({ view: "day", date })} transitionTypes={navTypes("zin")}>
              Open day <Icon name="right" small />
            </Link>
          </div>
          {dl.length ? (
            dl.map((e) => <Row key={e.id} e={e} href={openHref(e.id)} sel={e.id === selId} />)
          ) : (
            <p className="cal-emptyday">Nothing posted for this day.</p>
          )}
        </div>
      </div>
    </>
  );
}

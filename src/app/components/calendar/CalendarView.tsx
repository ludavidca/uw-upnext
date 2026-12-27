"use client";
// The Calendar tab: /calendar?view=day|week|month&date=YYYY-MM-DD. The URL is the state; each view is a
// pure render of it. Calendar links carry a transition type (transitions.ts) and the <ViewTransition>
// below maps it to a slide, or to a zoom between a month cell and its day.
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, ViewTransition } from "react";
import { withoutReposts } from "@/lib/events";
import { eventHref, parseCalendarParams } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import DayView from "./DayView";
import MonthView from "./MonthView";
import CalendarSkeleton from "./Skeleton";
import { CAL_VT } from "./transitions";
import WeekView from "./WeekView";
import "./calendar.css";

const noop = () => () => {};

export default function CalendarView() {
  // "today" is the visitor's calendar day, which the server can't know: render dates on the client only
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const params = useSearchParams();
  const pathname = usePathname();
  const { view, date } = parseCalendarParams(params);
  const { status, events: all } = useEvents();
  const events = useMemo(() => withoutReposts(all), [all]);
  const selId = params.get("event");
  const [filters, setFilters] = useState<ReadonlySet<string>>(new Set());
  // the first render with events rises in; later steps are carried by the view transitions
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (status !== "ready" || arrived) return;
    const t = setTimeout(() => setArrived(true), 700);
    return () => clearTimeout(t);
  }, [status, arrived]);

  const openHref = useCallback((id: string) => eventHref(pathname, params, id), [pathname, params]);
  const toggle = useCallback(
    (k: string) =>
      setFilters((f) => {
        const n = new Set(f);
        if (n.has(k)) n.delete(k);
        else n.add(k);
        return n;
      }),
    [],
  );

  let body;
  if (!mounted || status === "loading") body = <CalendarSkeleton view={view} date={mounted ? date : null} />;
  else if (status === "error")
    body = (
      <div className="cal-error" role="alert">
        <h1 id="cal-h">Couldn’t load events</h1>
        <p>Check your connection, then reload the page.</p>
        <button type="button" className="btn btn-quiet" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  else if (view === "week")
    body = <WeekView date={date} events={events} openHref={openHref} selId={selId} filters={filters} onToggle={toggle} onClear={() => setFilters(new Set())} />;
  else if (view === "month") body = <MonthView date={date} events={events} openHref={openHref} selId={selId} />;
  else body = <DayView date={date} events={events} openHref={openHref} selId={selId} />;

  return (
    <ViewTransition update={CAL_VT} enter="none" exit="none" default="none">
      <section className={`cal-body cal-v-${view} ${mounted && status === "ready" && !arrived ? "cal-arrive" : ""}`} aria-labelledby="cal-h" aria-busy={!mounted || status === "loading"}>
        {body}
      </section>
    </ViewTransition>
  );
}

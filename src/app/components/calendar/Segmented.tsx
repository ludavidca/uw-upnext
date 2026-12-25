"use client";
// Day / Week / Month. The navy thumb slides to the current view. Each view renders its own copy of the
// control (it sits in the view header), so the slide is replayed from the last index on mount; it also
// runs for browser back/forward.
import Link from "next/link";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { calendarHref, type CalendarView } from "@/lib/routes";
import { sameDay, TODAY } from "@/lib/dates";
import { weekStartFor } from "./model";
import { navTypes } from "./transitions";

const VIEWS: CalendarView[] = ["day", "week", "month"];
const LABEL: Record<CalendarView, string> = { day: "Day", week: "Week", month: "Month" };
let lastIndex: number | null = null;

export default function Segmented({ view, date }: { view: CalendarView; date: Date | null }) {
  const thumb = useRef<HTMLSpanElement>(null);
  const index = VIEWS.indexOf(view);

  useLayoutEffect(() => {
    const from = lastIndex;
    lastIndex = index;
    const el = thumb.current;
    if (from === null || from === index || !el?.animate) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: `translateX(${from * 100}%)` }, { transform: `translateX(${index * 100}%)` }], {
      duration: 260,
      easing: "cubic-bezier(.2,.8,.2,1)",
    });
  }, [index]);

  const hrefFor = (v: CalendarView) => {
    if (!date) return calendarHref({ view: v });
    if (v === "week") {
      const ws = weekStartFor(date);
      return calendarHref(sameDay(ws, TODAY) ? { view: "week" } : { view: "week", date: ws });
    }
    return calendarHref({ view: v, date });
  };

  return (
    <nav className="cal-seg" aria-label="Calendar view" style={{ "--si": index } as CSSProperties}>
      <span ref={thumb} className="cal-seg-thumb" aria-hidden="true" />
      {VIEWS.map((v, i) => (
        <Link
          key={v}
          href={hrefFor(v)}
          aria-current={v === view ? "page" : undefined}
          transitionTypes={navTypes(i > index ? "fwd" : "back")}
        >
          {LABEL[v]}
        </Link>
      ))}
    </nav>
  );
}

// Loading placeholders in the shape of each view, so nothing jumps when events arrive.
import type { CSSProperties } from "react";
import { MONTHS } from "@/lib/dates";
import type { CalendarView } from "@/lib/routes";
import { CalHead } from "./parts";

const Line = ({ w, h = 12 }: { w: string; h?: number }) => <span className="cal-sk cal-sk-line" style={{ width: w, height: h }} />;

export default function CalendarSkeleton({ view, date }: { view: CalendarView; date: Date | null }) {
  const title = view === "month" && date ? `${MONTHS[date.getMonth()]} ${date.getFullYear()}` : <Line w="min(260px,60vw)" h={28} />;
  return (
    <div aria-label="Loading events">
      <CalHead view={view} date={date} title={title} />
      {view === "week" && (
        <div className="cal-week" aria-hidden="true">
          {Array.from({ length: 7 }, (_, d) => (
            <div key={d} className="cal-day">
              <div className="cal-dh"><Line w="56px" h={16} /></div>
              {Array.from({ length: (d % 3) + 1 }, (_, i) => (
                <div key={i} className="cal-tile cal-sk-tile">
                  <span className="cal-media cal-sk" />
                  <div className="cal-tb"><Line w="40%" h={10} /><Line w="85%" h={14} /><Line w="60%" h={10} /></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {view === "month" && (
        <div className="cal-month" aria-hidden="true">
          <div className="cal-mgrid big">
            {Array.from({ length: 35 }, (_, i) => (
              <div key={i} className="cal-mcell">
                <span className="n"><Line w="18px" h={12} /></span>
              </div>
            ))}
          </div>
        </div>
      )}
      {view === "day" && (
        <div className="cal-layout" aria-hidden="true">
          <div className="cal-minimonth"><span className="cal-sk cal-sk-block" /></div>
          <div className="cal-agenda" style={{ "--span": 6 } as CSSProperties}>
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="cal-hr" />)}
            <div className="cal-blocks">
              <span className="cal-sk cal-blk" style={{ top: "calc(1 * var(--hpx))", height: "calc(2 * var(--hpx))", left: 2, right: 2 }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

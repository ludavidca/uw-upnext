"use client";
// Tonight / Tomorrow / This weekend (or the fallbacks), each a white card with a sticker heading.
// Rows: time, title, @handle · location; a small thumbnail on phones. Tonight carries the demo-clock now line.
import Link from "next/link";
import { DOW, NOW, isPast, time12, type HomeGroup, type UpnextEvent } from "@/lib/events";
import { calendarHref } from "@/lib/routes";
import Icon from "../shell/Icon";
import { GROUP_CAP, timeTBA } from "./homeData";
import Media from "./Media";

export const CLOCK_NOTE = `Demo clock: always ${time12(NOW)} today, so tonight has events ahead`;

export function NowLine() {
  return (
    <div className="nowline" role="note" aria-label={`Now, ${time12(NOW)}. ${CLOCK_NOTE}`} title={CLOCK_NOTE}>
      Now · {time12(NOW)}
    </div>
  );
}

export function GroupHead({ group, children }: { group: Pick<HomeGroup, "key" | "title">; children: React.ReactNode }) {
  return (
    <div className="ghead">
      <h2 id={`grp-${group.key}`} className={`display${group.key === "tonight" ? " sticker sticker-accent" : ""}`}>{group.title}</h2>
      {children}
    </div>
  );
}

interface RowProps {
  e: UpnextEvent;
  dayPrefix: boolean;
  selected: boolean;
  href: string;
  i: number;
}

function Row({ e, dayPrefix, selected, href, i }: RowProps) {
  const pm = e.start.getHours() >= 12;
  return (
    <div
      className={`hrow${isPast(e) ? " past" : ""}${selected ? " sel" : ""}`}
      data-id={e.id}
      style={{ "--i": i } as React.CSSProperties}
    >
      <Link className="hrow-link" href={href} scroll={false} aria-current={selected ? "true" : undefined}>
        {timeTBA(e) ? (
          <span className="tcol tba" title="No start time posted">
            TBA<small>time</small>
          </span>
        ) : (
          <span className="tcol">
            {time12(e.start, false)}
            <small>{pm ? "PM" : "AM"}</small>
          </span>
        )}
        <span className="hmain">
          <span className="htitle">{e.title}</span>
          <span className="hsub">
            {dayPrefix && `${DOW[e.start.getDay()]} · `}
            {e.handle} · {e.location}
          </span>
        </span>
        <Media event={e} className="thumb" sizes="44px" />
      </Link>
    </div>
  );
}

interface DayGroupsProps {
  groups: HomeGroup[];
  selected: string | null;
  hrefFor: (id: string) => string;
}

export default function DayGroups({ groups, selected, hrefFor }: DayGroupsProps) {
  return (
    <div className="glist">
      {groups.map((g, gi) => {
        const prefix = g.days.length > 1;
        const shown = g.events.slice(0, GROUP_CAP);
        const more = g.events.length - shown.length;
        const rows = shown.map((e, ri) => (
          <Row key={e.id} e={e} dayPrefix={prefix} selected={selected === e.id} href={hrefFor(e.id)} i={Math.min(gi * 2 + ri, 10)} />
        ));
        if (g.isToday && rows.length) {
          // the now line sits before the first event that hasn't started (or at the end)
          const at = shown.findIndex((e) => e.start > NOW);
          rows.splice(at < 0 ? rows.length : at, 0, <NowLine key="now" />);
        }
        return (
          <section key={g.key} className="grp" aria-labelledby={`grp-${g.key}`}>
            <GroupHead group={g}>
              <span>{g.sub}</span>
            </GroupHead>
            {rows.length ? rows : <p className="emptyday">Nothing posted yet.</p>}
            {more > 0 && (
              <Link className="gmore" href={calendarHref({ view: prefix ? "week" : "day", date: g.days[0] })} transitionTypes={["page-fwd"]}>
                {more} more {prefix ? "this weekend" : `on ${DOW[g.days[0].getDay()]}`} in the calendar
                <Icon name="right" small />
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}

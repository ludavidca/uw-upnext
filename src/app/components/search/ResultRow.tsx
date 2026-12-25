"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DOW, MONTHS, isNow, sameDay, time12, TODAY, type UpnextEvent } from "@/lib/events";
import EventMedia from "../event/EventMedia";
import { timeUnknown } from "../calendar/model";
import { excerpts, highlight } from "./model";

function Hl({ text, words }: { text: string; words: string[] }) {
  return (
    <>
      {highlight(text, words).map((p, i) =>
        // keyed by content, so a mark whose match changes remounts and fades in
        p.hit ? <mark key={`${i}:${p.text}`}>{p.text}</mark> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

const when = (e: UpnextEvent) =>
  `${sameDay(e.start, TODAY) ? "Today" : `${DOW[e.start.getDay()]} ${MONTHS[e.start.getMonth()].slice(0, 3)} ${e.start.getDate()}`} · ${timeUnknown(e) ? "Time not posted" : time12(e.start)}${isNow(e) ? " · now" : ""}`;

export default function ResultRow({
  event: e, href, words, index, active, option, open, onPick,
}: {
  event: UpnextEvent; href: string; words: string[]; index: number;
  /** palette keyboard highlight */ active?: boolean;
  /** palette rows are listbox options */ option?: boolean;
  /** this event is open in the panel */ open?: boolean;
  onPick?: () => void;
}) {
  const snips = words.length ? excerpts(e, words) : [];
  return (
    <div
      className={`sr-row ${active ? "kb" : ""} ${open ? "is-open" : ""}`}
      style={{ "--i": Math.min(index, 8) } as CSSProperties}
      data-id={e.id}
      role={option ? "option" : undefined}
      id={option ? `sro-${e.id}` : undefined}
      aria-selected={option ? !!active : undefined}
    >
      <Link className="sr-link" href={href} scroll={false} onClick={onPick} id={`sr-${e.id}`} aria-current={open ? "true" : undefined}>
        <EventMedia event={e} variant="thumb" />
        <span className="sr-main">
          <span className="sr-time tabular">{when(e)}</span>
          <span className="sr-title"><Hl text={e.title} words={words} /></span>
          <span className="sr-sub"><Hl text={`${e.handle} · ${e.location}`} words={words} /></span>
          {snips.length > 0 && (
            <span className="sr-snip"><Hl text={snips.join(" · ")} words={words} /></span>
          )}
        </span>
      </Link>
    </div>
  );
}

"use client";
// /club/<account>: the club's avatar, handle, an Instagram button, and its events (coming up, then earlier).
// No bio: the data has none. Events open the panel on this page.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { isNow, isPast, monthDay, shortDay, timeRange, withoutReposts, type UpnextEvent } from "@/lib/events";
import { clubEvents, clubInstagram } from "@/lib/club";
import { eventHref } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import Icon from "../shell/Icon";
import ResultRow from "../search/ResultRow";
import { LAST_DAY, inWindow } from "../search/model";
import { timeUnknown } from "../calendar/model";
import ClubAvatar from "./ClubAvatar";
import EventMedia from "./EventMedia";

function ClubCard({ event: e, href, open, eager }: { event: UpnextEvent; href: string; open: boolean; eager?: boolean }) {
  return (
    <Link className={`club-card ${open ? "is-open" : ""}`} href={href} scroll={false} aria-current={open ? "true" : undefined}>
      <EventMedia event={e} variant="card" eager={eager} />
      <span className="club-meta tabular">
        {shortDay(e.start)} · {timeUnknown(e) ? "Time not posted" : timeRange(e.start, e.end)}
        {isNow(e) && <span className="pill">Now</span>}
      </span>
      <span className="club-ctitle">{e.title}</span>
      <span className="club-csub">{e.location}</span>
    </Link>
  );
}

function List({ events, hrefFor, openId, first }: { events: UpnextEvent[]; hrefFor: (id: string) => string; openId: string | null; first?: boolean }) {
  return (
    <>
      <div className="club-grid">
        {/* the first row is above the fold (and the likely LCP): load it eagerly */}
        {events.map((e, i) => <ClubCard key={e.id} event={e} href={hrefFor(e.id)} open={openId === e.id} eager={first && i < 4} />)}
      </div>
      <div className="club-rows">
        {events.map((e, i) => <ResultRow key={e.id} event={e} href={hrefFor(e.id)} words={[]} index={i} open={openId === e.id} />)}
      </div>
    </>
  );
}

export default function ClubView({ account }: { account: string }) {
  const { status, events } = useEvents();
  const pathname = usePathname();
  const params = useSearchParams();
  const list = useMemo(() => withoutReposts(clubEvents(events, account)), [events, account]);
  const up = list.filter(inWindow);
  const past = list.filter((e) => isPast(e)).reverse().slice(0, 8); // the most recent few
  const openId = params.get("event");
  const hrefFor = (id: string) => eventHref(pathname, params, id);

  if (status === "loading") {
    return (
      <div className="club-head" aria-busy="true">
        <span className="ev-cm ev-cm-lg club-sk" />
        <span className="sr-only" role="status">Loading club…</span>
      </div>
    );
  }
  if (!list.length) {
    return (
      <div className="sr-empty" role="status">
        <h1 className="club-h">Club not found</h1>
        <p>@{account} hasn’t posted any events on UW Upnext.</p>
        <Link className="btn btn-quiet club-back" href="/">Back to home</Link>
      </div>
    );
  }

  const ref = list.find((e) => !/^https?:/.test(e.image)) ?? list[0];
  const ig = clubInstagram(ref);
  return (
    <article className="club">
      <header className="club-head">
        <ClubAvatar account={ref.account} image={ref.image} id={ref.id} size="lg" />
        <div className="club-headtext">
          <h1 className="club-h">{ref.handle}</h1>
          <p className="club-stats"><b>{up.length}</b> coming up</p>
          <a className="btn btn-primary club-ig" href={ig.url} target="_blank" rel="noopener noreferrer">
            Open {ig.name} on Instagram
            <Icon name="ext" small />
          </a>
        </div>
      </header>
      <h2 className="club-sec">Coming up</h2>
      {up.length ? (
        <List events={up} hrefFor={hrefFor} openId={openId} first />
      ) : (
        <p className="club-none">
          Nothing coming up before {monthDay(LAST_DAY)}. New events appear on the club’s Instagram first.
        </p>
      )}
      {past.length > 0 && (
        <>
          <h2 className="club-sec">Earlier</h2>
          <div className="club-past">
            <List events={past} hrefFor={hrefFor} openId={openId} first={!up.length} />
          </div>
        </>
      )}
    </article>
  );
}

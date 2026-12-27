"use client";
// Home: Featured, then Tonight / Tomorrow / This weekend, then a link into the week.
// Rows and cards open the event with ?event=<id> (the layout's EventPanelSlot renders the panel).
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef } from "react";
import { featured, homeGroups, withoutReposts } from "@/lib/events";
import { calendarHref, eventHref } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import Icon from "../shell/Icon";
import DayGroups from "./DayGroups";
import Featured from "./Featured";
import HomeSkeleton from "./HomeSkeleton";
import RowPreview from "./RowPreview";
import { tidyGroups } from "./homeData";
import "./home.css";

export default function Home() {
  const { status, events: all, byId } = useEvents();
  const events = useMemo(() => withoutReposts(all), [all]);
  const params = useSearchParams();
  const pathname = usePathname();
  const selected = params.get("event");
  const root = useRef<HTMLDivElement>(null);
  const hrefFor = useCallback((id: string) => eventHref(pathname, params, id), [pathname, params]);
  const feat = useMemo(() => featured(events), [events]);
  const groups = useMemo(() => tidyGroups(homeGroups(events)), [events]);

  if (status === "loading") return <HomeSkeleton />;
  if (status === "error") {
    return (
      <div className="home">
        <h1 className="sr-only">What’s on at UW</h1>
        <div className="home-error" role="alert">
          <h2 className="display">Couldn’t load events</h2>
          <p>Check your connection, then try again.</p>
          <button type="button" className="btn btn-quiet" onClick={() => location.reload()}>
            Try again
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="home stg" ref={root}>
      <h1 className="sr-only">What’s on at UW</h1>
      <Featured events={feat} selected={selected} hrefFor={hrefFor} />
      <DayGroups groups={groups} selected={selected} hrefFor={hrefFor} />
      <Link className="seeweek link-u" href={calendarHref({ view: "week" })} transitionTypes={["page-fwd"]}>
        See the whole week in the calendar <Icon name="right" small />
      </Link>
      <RowPreview root={root} byId={byId} disabled={!!selected} />
    </div>
  );
}

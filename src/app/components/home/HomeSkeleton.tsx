"use client";
// Loading state with the final layout: four featured stickers and three group cards of rows, so nothing
// moves when the events arrive.
import { useSyncExternalStore } from "react";
import { homeGroups } from "@/lib/events";
import { FeaturedHeading } from "./Featured";
import { GroupHead } from "./DayGroups";

const W_TITLE = [78, 62, 70, 54];
const W_SUB = [46, 52, 38, 44];
const ROWS = [4, 3, 4];
const noop = () => () => {};
// Group titles depend on the visitor's weekday, which the server can't know: placeholders until hydrated.
const clientTitles = () => TITLES;
const serverTitles = () => null;
const TITLES = homeGroups([]).map((g) => ({ key: g.key, title: g.title }));

export default function HomeSkeleton() {
  const titles = useSyncExternalStore(noop, clientTitles, serverTitles);
  return (
    <div className="home" aria-busy="true">
      <h1 className="sr-only">What’s on at UW</h1>
      <p className="sr-only" role="status">Loading events</p>
      <section className="home-feat" aria-hidden="true">
        <FeaturedHeading />
        <div className="featrow">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="feat sk-feat">
              <div className="media sk" />
              <div className="feat-when"><span className="sk sk-line" style={{ width: "38%", height: 11 }} /></div>
              <div className="feat-t"><span className="sk sk-line" style={{ width: "82%", height: 16 }} /></div>
              <div className="feat-s"><span className="sk sk-line" style={{ width: "56%", height: 11 }} /></div>
            </div>
          ))}
        </div>
      </section>
      <div className="glist" aria-hidden="true">
        {ROWS.map((n, gi) => {
          const g = titles?.[gi];
          return (
            <section key={gi} className="grp">
              {gi === 0 ? (
                <GroupHead group={{ key: "tonight", title: "Tonight" }}><span className="sk sk-sub" /></GroupHead>
              ) : g ? (
                <GroupHead group={g}><span className="sk sk-sub" /></GroupHead>
              ) : (
                <div className="ghead"><span className="sk sk-line" style={{ width: "44%", height: 18, margin: "6px 0" }} /><span className="sk sk-sub" /></div>
              )}
              {gi === 0 && <div className="nowline sk-now"><span className="sk sk-line" style={{ width: 96 }} /></div>}
              {Array.from({ length: n }, (_, i) => (
                <div key={i} className="hrow sk-row">
                  <span className="tcol"><span className="sk sk-line" /></span>
                  <span className="hmain">
                    <span className="sk sk-line" style={{ width: `${W_TITLE[i % 4]}%`, height: 14 }} />
                    <span className="sk sk-line" style={{ width: `${W_SUB[i % 4]}%`, height: 10 }} />
                  </span>
                  <span className="sk thumb" />
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

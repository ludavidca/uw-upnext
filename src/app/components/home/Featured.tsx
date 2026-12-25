"use client";
// Featured: the four most-liked events ahead in the next 7 days, as tilted white sticker cards.
// Desktop: one row (the first card wider). Phone: a scroll-snap row that fades on the side with more to see.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { isNow, type UpnextEvent } from "@/lib/events";
import { dayWord, timeTBA } from "./homeData";
import { time12 } from "@/lib/events";
import Media from "./Media";


export function FeaturedHeading() {
  return (
    <div className="sec-h">
      <h2 id="feat-h" className="sticker display">Featured</h2>
      <span>Most liked on Instagram, next 7 days</span>
    </div>
  );
}

/** Toggles .fl / .fr so the phone row's edge fade shows only where there's more to scroll. */
function useEdgeFade() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fr = ref.current;
    if (!fr) return;
    const up = () => {
      const max = fr.scrollWidth - fr.clientWidth;
      fr.classList.toggle("fl", fr.scrollLeft > 4);
      fr.classList.toggle("fr", max > 4 && fr.scrollLeft < max - 4);
    };
    up();
    fr.addEventListener("scroll", up, { passive: true });
    window.addEventListener("resize", up);
    return () => {
      fr.removeEventListener("scroll", up);
      window.removeEventListener("resize", up);
    };
  }, []);
  return ref;
}

interface FeaturedProps {
  events: UpnextEvent[];
  selected: string | null;
  hrefFor: (id: string) => string;
}

export default function Featured({ events, selected, hrefFor }: FeaturedProps) {
  const row = useEdgeFade();
  if (!events.length) return null;
  return (
    <section className="home-feat" aria-labelledby="feat-h">
      <FeaturedHeading />
      <div className="featrow" ref={row}>
        {events.map((e, i) => (
          <Link
            key={e.id}
            href={hrefFor(e.id)}
            scroll={false}
            className={`feat${selected === e.id ? " sel" : ""}`}
            aria-current={selected === e.id ? "true" : undefined}
            style={{ "--i": i } as React.CSSProperties}
          >
            <Media event={e} eager /* all four sit above the fold on desktop */ sizes="(min-width: 900px) 30vw, 80vw" />
            <div className="feat-when">
              <span>
                {dayWord(e.start)} · <span className="time">{timeTBA(e) ? "Time TBA" : time12(e.start)}</span>
              </span>
              {isNow(e) && <span className="pill">Now</span>}
            </div>
            <div className="feat-t">{e.title}</div>
            <div className="feat-s">
              {e.handle} · {e.location}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

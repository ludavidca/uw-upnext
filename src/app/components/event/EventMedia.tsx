"use client";
// An event's picture. Photos fill their box; posters sit contained on a calm mat tinted from the poster.
// Fades in on load; a titled mat stands in when the file is missing.
// The panel's hero is the shared element the tapped picture grows into (see shell/heroMorph); thumbs and
// cards carry the anchor it grows out of.
import { useState, ViewTransition, type CSSProperties } from "react";
import type { UpnextEvent } from "@/lib/events";
import { useImageInfo } from "@/lib/imageInfo";
import { eventImageProps, HERO_SIZES } from "@/lib/heroImage";
import { HERO, HeroAnchor } from "../shell/heroMorph";

type Variant = "hero" | "thumb" | "card";
const SIZES: Record<Variant, string> = {
  hero: HERO_SIZES,
  thumb: "56px",
  card: "(min-width: 900px) 25vw, 160px",
};

export default function EventMedia({ event, variant, eager }: { event: UpnextEvent; variant: Variant; eager?: boolean }) {
  const info = useImageInfo(event.image, event.id);
  const [state, setState] = useState<{ src: string; s: "loading" | "ok" | "broken" }>({ src: event.image, s: "loading" });
  const s = state.src === event.image ? state.s : "loading";
  const poster = info ? !info.photo : variant !== "thumb";
  const alt = `${poster ? "Poster for" : "Photo from"} ${event.title}`;
  const style = info?.tint ? ({ "--tint": info.tint } as CSSProperties) : undefined;
  const hero = variant === "hero";
  const img = eventImageProps(event.image, SIZES[variant]);
  const done = (ok: boolean) => setState({ src: event.image, s: ok ? "ok" : "broken" });

  const frame = (
    <div
      className={`ev-media ev-media-${variant} ${poster ? "is-poster" : "is-photo"} ${s === "ok" ? "ld" : ""} ${s === "broken" ? "broken" : ""}`}
      style={style}
    >
      {s === "broken" ? (
        <span className="ev-mfall" role="img" aria-label={alt}>
          <span className="ev-mfall-t" aria-hidden="true">{event.title}</span>
          <span className="ev-mfall-c" aria-hidden="true">{event.handle}</span>
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- resized through next/image's loader (eventImageProps)
        <img
          key={event.image}
          {...img}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          // Listeners instead of onLoad/onError: an <img> without onLoad lets React wait for the hero to
          // decode before the open transition starts.
          ref={(el) => {
            if (!el) return;
            if (el.complete) {
              if (s === "loading") done(el.naturalWidth > 0);
              return;
            }
            const ok = () => done(true);
            const bad = () => done(false);
            el.addEventListener("load", ok, { once: true });
            el.addEventListener("error", bad, { once: true });
            return () => {
              el.removeEventListener("load", ok);
              el.removeEventListener("error", bad);
            };
          }}
        />
      )}
      {!hero && <HeroAnchor id={event.id} image={event.image} />}
    </div>
  );

  if (!hero) return frame;
  return (
    <ViewTransition name={HERO} share="evp-hero" enter="none" exit="none" update="none">
      {frame}
    </ViewTransition>
  );
}

"use client";
// An event's picture. Photos fill their box; posters sit contained on a calm mat tinted from the poster.
// Fades in on load; a titled mat stands in when the file is missing.
import { useState, type CSSProperties } from "react";
import type { UpnextEvent } from "@/lib/events";
import { useImageInfo } from "@/lib/imageInfo";

type Variant = "hero" | "thumb" | "card";

export default function EventMedia({ event, variant, eager }: { event: UpnextEvent; variant: Variant; eager?: boolean }) {
  const info = useImageInfo(event.image, event.id);
  const [state, setState] = useState<{ src: string; s: "loading" | "ok" | "broken" }>({ src: event.image, s: "loading" });
  const s = state.src === event.image ? state.s : "loading";
  const poster = info ? !info.photo : variant !== "thumb";
  const alt = `${poster ? "Poster for" : "Photo from"} ${event.title}`;
  const style = info?.tint ? ({ "--tint": info.tint } as CSSProperties) : undefined;

  return (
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
        // plain <img>: local posters and remote WUSA photos, no resizing needed at these sizes
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={event.image}
          src={event.image}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          ref={(el) => {
            if (el?.complete && el.naturalWidth && s === "loading") setState({ src: event.image, s: "ok" });
          }}
          onLoad={() => setState({ src: event.image, s: "ok" })}
          onError={() => setState({ src: event.image, s: "broken" })}
        />
      )}
    </div>
  );
}

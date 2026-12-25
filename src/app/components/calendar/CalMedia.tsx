"use client";
// An event picture for calendar tiles and rows. The data doesn't say whether a post is a photo or a
// poster, so every picture shows whole ("contain") on a mat tinted from its own edge colour, which
// is how the prototype shows posters. Landscape pictures fill the frame. A broken picture shows the
// title on the mat instead of a browser icon.
import { useState, type CSSProperties } from "react";
import type { UpnextEvent } from "@/lib/events";
import { HeroAnchor } from "../shell/heroMorph";

const TINTS = new Map<string, string>(); // sampled once per page load
const SHAPES = new Map<string, "wide" | "tall">();

function sample(img: HTMLImageElement): string | null {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const x = c.getContext("2d");
    if (!x) return null;
    x.drawImage(img, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < 256; i++) {
      const px = i % 16, py = (i / 16) | 0;
      if (px > 1 && px < 14 && py > 1 && py < 14) continue; // edges only
      r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; n++;
    }
    const R = r / n / 255, G = g / n / 255, B = b / n / 255;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const dd = mx - mn;
      s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      h = (mx === R ? (G - B) / dd + (G < B ? 6 : 0) : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4) * 60;
    }
    return `color-mix(in oklab, hsl(${h.toFixed(0)} ${Math.min(s * 100, 60).toFixed(0)}% 50%) var(--mat-mix), var(--mat-base))`;
  } catch {
    return null; // cross-origin (WUSA) pictures can't be read; keep the plain mat
  }
}

export default function CalMedia({ e, className = "", eager }: { e: UpnextEvent; className?: string; eager?: boolean }) {
  const [state, setState] = useState<"loading" | "ok" | "broken">(TINTS.has(e.id) || SHAPES.has(e.id) ? "ok" : "loading");
  const [tint, setTint] = useState(TINTS.get(e.id) ?? null);
  const [shape, setShape] = useState(SHAPES.get(e.id) ?? "tall");

  const onLoad = (img: HTMLImageElement) => {
    const s = img.naturalWidth / img.naturalHeight >= 1.3 ? "wide" : "tall";
    SHAPES.set(e.id, s);
    setShape(s);
    if (!TINTS.has(e.id)) {
      const t = sample(img);
      if (t) TINTS.set(e.id, t);
    }
    setTint(TINTS.get(e.id) ?? null);
    setState("ok");
  };

  return (
    <div
      className={`cal-media ${shape === "wide" ? "wide" : ""} ${state === "ok" ? "ld" : ""} ${state === "broken" ? "broken" : ""} ${className}`}
      style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
    >
      {state === "broken" ? (
        <span className="cal-mfall" role="img" aria-label={`Picture for ${e.title}`}>
          <span aria-hidden="true">{e.title}</span>
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local posters plus remote WUSA photos; sizes vary per tile
        <img
          src={e.image}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          ref={(img) => {
            if (img && img.complete && img.naturalWidth && state === "loading") onLoad(img);
          }}
          onLoad={(ev) => onLoad(ev.currentTarget)}
          onError={() => setState("broken")}
        />
      )}
      <HeroAnchor id={e.id} image={e.image} />
    </div>
  );
}

"use client";
// Event picture for Home: photos fill and crop; Instagram posters sit whole on a mat tinted from their own
// border. The picture fades and un-blurs in; if it fails, the mat carries the title instead.
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { UpnextEvent } from "@/lib/events";
import { HeroAnchor } from "../shell/heroMorph";

// Shared across mounts, so a picture seen once doesn't fade in again after navigation.
const LOADED = new Set<string>();
const FAILED = new Set<string>();
const TINTS = new Map<string, string>();

/** WUSA rows are event photos; Instagram posts are mostly posters, so they're shown whole. */
export const isPoster = (e: UpnextEvent) => !/^https?:/.test(e.image);

/** The poster's border colour, softened into a mat (same recipe as the prototype). */
function sampleTint(img: HTMLImageElement): string | null {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return null;
    x.drawImage(img, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < 256; i++) {
      const px = i % 16, py = (i / 16) | 0;
      if (px > 1 && px < 14 && py > 1 && py < 14) continue;
      r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; n++;
    }
    r /= n * 255; g /= n * 255; b /= n * 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const dd = mx - mn;
      s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      h *= 60;
    }
    if (s < 0.12) return "var(--wash-2)"; // near-grey borders make a drab mat; use the warm paper instead
    return `color-mix(in oklab, hsl(${h.toFixed(0)} ${Math.min(s * 100, 60).toFixed(0)}% 50%) var(--mat-mix), var(--mat-base))`;
  } catch {
    return null;
  }
}

const initials = (t: string) =>
  t.replace(/[^A-Za-z0-9 /]/g, "").split(/[\s/]+/)
    .filter((w, _, a) => w && !/^(of|the|x|and)$/i.test(w) && !(w === "UW" && a.length > 2))
    .map((w) => w[0]).join("").slice(0, 2).toUpperCase();

interface MediaProps {
  event: UpnextEvent;
  /** Extra class on the frame: "thumb" for phone row thumbnails. */
  className?: string;
  /** The `sizes` hint for next/image. */
  sizes: string;
  eager?: boolean;
  /** For a picture outside its event's link (the hover preview): selector for the link it stands for. */
  heroLink?: string;
}

export default function Media({ event: e, className = "", sizes, eager, heroLink }: MediaProps) {
  const poster = isPoster(e);
  const [loaded, setLoaded] = useState(() => LOADED.has(e.id));
  const [failed, setFailed] = useState(() => FAILED.has(e.id));
  const [tint, setTint] = useState(() => TINTS.get(e.id));
  const alt = poster ? `Poster for ${e.title}` : `Photo from ${e.title}`;
  const style = tint ? ({ "--tint": tint } as CSSProperties) : undefined;
  const cls = `media${poster ? " poster" : ""}${className ? ` ${className}` : ""}`;

  if (failed) {
    return (
      <div className={`${cls} broken`} style={style}>
        <span className="mfall" role="img" aria-label={alt}>
          <span className="mfall-i" aria-hidden="true">{initials(e.title)}</span>
          <span className="mfall-t" aria-hidden="true">{e.title}</span>
          <span className="mfall-c" aria-hidden="true">{e.handle}</span>
        </span>
        <HeroAnchor id={e.id} image={e.image} link={heroLink} />
      </div>
    );
  }
  return (
    <div className={`${cls}${loaded ? " ld" : ""}`} style={style}>
      <Image
        src={e.image}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        onLoad={(ev) => {
          LOADED.add(e.id);
          setLoaded(true);
          if (poster && !TINTS.has(e.id)) {
            const t = sampleTint(ev.currentTarget);
            if (t) {
              TINTS.set(e.id, t);
              setTint(t);
            }
          }
        }}
        onError={() => {
          FAILED.add(e.id);
          setFailed(true);
        }}
      />
      <HeroAnchor id={e.id} image={e.image} link={heroLink} />
    </div>
  );
}

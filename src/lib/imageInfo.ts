"use client";
// Reads a little colour out of an event image, once per image, for the poster mat and club avatars:
//   - `tint`: the poster's edge colour, mixed into --mat-base (a calm mat behind a contained poster);
//   - `avatar`: the poster's most saturated hue, for club initials;
//   - `photo`: true when the image looks like a photo (busy everywhere) rather than a flat poster.
// Only same-origin images can be read (WUSA's remote photos can't), so those fall back to the plain mat.
import { useEffect, useState } from "react";
import { smallImageSrc } from "./heroImage";

export interface ImageInfo {
  tint: string | null;
  avatar: { bg: string; fg: string } | null;
  photo: boolean;
}

// Hand-checked photos from the prototype; everything else is decided by the flatness test below.
const KNOWN_PHOTOS = new Set(
  "Cz_btBEAv4V C9en3Jtu3sf DB17MC6ybXt C_fwM2Gge20 C9RJLkigMv4 C480nZ5AUF1 C1upcdeuDqT C9WvoWbu6S1 C9g0f_yApst C-tU7gMAn1e C87m2xNJw_0 C3A3Kv5APX4 C9i2rTsgxql C45nxmqAHi3 DBjdysIxbBA C_dvCEmRZNS C4k1B47Aqav C7hPGuRg-Wm C5oUHHaAcW1".split(
    " ",
  ),
);

const cache = new Map<string, ImageInfo>();
const pending = new Map<string, Promise<ImageInfo>>();
const NONE: ImageInfo = { tint: null, avatar: null, photo: false };

function hsl(r: number, g: number, b: number) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s };
}

function analyse(img: HTMLImageElement, id: string): ImageInfo {
  const N = 16;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return NONE;
  x.drawImage(img, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data;
  const px = (i: number) => [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255];

  // mat: the average of the outer ring of pixels
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < N * N; i++) {
    const cx = i % N, cy = (i / N) | 0;
    if (cx > 1 && cx < N - 2 && cy > 1 && cy < N - 2) continue;
    const [pr, pg, pb] = px(i);
    r += pr; g += pg; b += pb; n++;
  }
  const m = hsl(r / n, g / n, b / n);
  const tint = `color-mix(in oklab, hsl(${m.h.toFixed(0)} ${Math.min(m.s * 100, 60).toFixed(0)}% 50%) var(--mat-mix), var(--mat-base))`;

  // avatar: the hue of the most saturated pixels, so dark posters still yield a colour
  const all = Array.from({ length: N * N }, (_, i) => {
    const [pr, pg, pb] = px(i);
    return { s: Math.max(pr, pg, pb) - Math.min(pr, pg, pb), pr, pg, pb };
  }).sort((p, q) => q.s - p.s).slice(0, 32);
  const ar = all.reduce((a, p) => a + p.pr, 0) / all.length;
  const ag = all.reduce((a, p) => a + p.pg, 0) / all.length;
  const ab = all.reduce((a, p) => a + p.pb, 0) / all.length;
  const av = hsl(ar, ag, ab);
  const sat = Math.min(Math.max(av.s * 100, 18), 55);
  const avatar = {
    bg: `color-mix(in oklab, hsl(${av.h.toFixed(0)} ${sat.toFixed(0)}% 50%) var(--avatar-mix), var(--surface))`,
    fg: `color-mix(in oklab, hsl(${av.h.toFixed(0)} ${Math.min(sat + 10, 70).toFixed(0)}% 32%) 45%, var(--ink))`,
  };

  // photo vs poster: posters have runs of near-identical neighbouring pixels (flat fills, type on a ground)
  let flat = 0;
  for (let i = 0; i < N * N; i++) {
    if (i % N === N - 1) continue;
    const [a1, a2, a3] = px(i), [b1, b2, b3] = px(i + 1);
    if (Math.abs(a1 - b1) + Math.abs(a2 - b2) + Math.abs(a3 - b3) < 0.06) flat++;
  }
  const photo = KNOWN_PHOTOS.has(id) || flat / (N * (N - 1)) < 0.22;
  return { tint, avatar, photo };
}

/** Loads (or reuses) the analysis for one image. Remote images resolve to the plain fallback. */
export function imageInfo(src: string, id: string): Promise<ImageInfo> {
  const hit = cache.get(src);
  if (hit) return Promise.resolve(hit);
  const p = pending.get(src);
  if (p) return p;
  const remote = /^https?:/.test(src);
  const job = new Promise<ImageInfo>((resolve) => {
    if (remote) return resolve({ ...NONE, photo: KNOWN_PHOTOS.has(id) });
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      let info = NONE;
      try {
        info = analyse(img, id);
      } catch {
        /* unreadable: keep the fallback */
      }
      resolve(info);
    };
    img.onerror = () => resolve(NONE);
    img.src = smallImageSrc(src); // a small resized copy: the analysis reads a tiny canvas anyway
  }).then((info) => {
    cache.set(src, info);
    pending.delete(src);
    return info;
  });
  pending.set(src, job);
  return job;
}

/** The cached analysis right away (null until known), refreshed once the image has been read. */
export function useImageInfo(src: string | null | undefined, id = ""): ImageInfo | null {
  const [state, setState] = useState<{ src: string; info: ImageInfo } | null>(null);
  useEffect(() => {
    if (!src || cache.has(src)) return;
    let live = true;
    imageInfo(src, id).then((info) => live && setState({ src, info }));
    return () => {
      live = false;
    };
  }, [src, id]);
  if (!src) return null;
  return cache.get(src) ?? (state?.src === src ? state.info : null);
}

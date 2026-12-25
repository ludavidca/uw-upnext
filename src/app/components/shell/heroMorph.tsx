"use client";
// Shared-element hero: the picture you tapped grows into the event panel's hero, and shrinks back on close.
//
// React pairs a <ViewTransition name> that leaves with one of the same name that arrives in the same
// transition ("share"). The panel's hero is named HERO (EventMedia variant="hero"). On the page side, only the
// picture last pressed carries a <HeroAnchor> of that name, and only while no panel is showing, so:
//   open:  the anchor leaves as the panel's hero arrives -> the hero grows out of the tapped picture;
//   close: the hero leaves as the anchor comes back      -> the hero shrinks into it.
// The anchor is an empty box over the picture: it gives the morph its geometry, and the hero's own snapshot
// stays opaque the whole way (see globals.css, "shared-element hero"), so nothing is see-through over text.
import { useSearchParams } from "next/navigation";
import {
  createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, ViewTransition,
  type ReactNode,
} from "react";
import { preload } from "react-dom";
import { heroImageProps } from "@/lib/heroImage";

export const HERO = "evp-hero";

// ---- which picture was pressed last (one at a time, page-wide) ----
let source: string | null = null;
const listeners = new Set<() => void>();
const setSource = (k: string) => {
  if (source === k) return;
  source = k;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// ---- whether the panel is showing: the URL's ?event=, unless it's being dismissed ----
// Closing hides the panel inside a transition first (so the hero can fly back), then fixes the URL.
const PanelCtx = createContext<{ dismissed: string | null; setDismissed: (id: string | null) => void }>({
  dismissed: null,
  setDismissed: () => {},
});

export function PanelProvider({ children }: { children: ReactNode }) {
  const [dismissed, setDismissed] = useState<string | null>(null);
  const value = useMemo(() => ({ dismissed, setDismissed }), [dismissed]);
  return <PanelCtx.Provider value={value}>{children}</PanelCtx.Provider>;
}
export const usePanelState = () => useContext(PanelCtx);

/** Drop inside a picture's frame (it must be position: relative), within the link that opens the event.
 *  `link` is for a picture outside that link (Home's hover preview): a selector for the link(s) it stands for. */
export function HeroAnchor({ id, image, link: linkSel }: { id: string; image: string; link?: string }) {
  const key = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const params = useSearchParams();
  const { dismissed } = usePanelState();
  const current = useSyncExternalStore(subscribe, () => source, () => null);
  const urlId = params.get("event");
  const panelShowing = !!urlId && urlId !== dismissed;

  // Claim the morph when the picture's link is pressed, and warm the hero image so the panel can open on it.
  useEffect(() => {
    const own = ref.current?.closest("a");
    const links = linkSel ? Array.from(document.querySelectorAll<HTMLElement>(linkSel)) : own ? [own] : [];
    const claim = () => {
      if (ref.current?.getClientRects().length) setSource(key); // skip pictures hidden at this size
    };
    const warm = () => {
      const p = heroImageProps(image);
      preload(p.src, { as: "image", imageSrcSet: p.srcSet, imageSizes: p.sizes, fetchPriority: "high" });
    };
    if (linkSel && links.length) warm(); // the preview is up: its row is about to be clicked
    for (const l of links) {
      l.addEventListener("pointerdown", claim);
      l.addEventListener("click", claim, true); // keyboard
      l.addEventListener("pointerenter", warm);
      l.addEventListener("focus", warm);
      l.addEventListener("touchstart", warm, { passive: true });
    }
    return () => {
      for (const l of links) {
        l.removeEventListener("pointerdown", claim);
        l.removeEventListener("click", claim, true);
        l.removeEventListener("pointerenter", warm);
        l.removeEventListener("focus", warm);
        l.removeEventListener("touchstart", warm);
      }
    };
  }, [key, image, linkSel]);

  // Hidden while its own panel is open, so the name is never on two elements at once.
  const named = current === key && !panelShowing;
  return (
    <span ref={ref} className="hero-anchor" aria-hidden="true" data-for={id}>
      {named && (
        <ViewTransition name={HERO} share="evp-hero" enter="none" exit="none" update="none">
          <span className="hero-anchor-box" />
        </ViewTransition>
      )}
    </span>
  );
}

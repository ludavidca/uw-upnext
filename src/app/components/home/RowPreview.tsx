"use client";
// Desktop row preview: hovering or keyboard-focusing a row shows its picture in a floating card anchored
// beside the row's list column, never over the row, kept inside the viewport. Mouse and keyboard only.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { UpnextEvent } from "@/lib/events";
import { whenText } from "./homeData";
import Media from "./Media";

const canPeek = () => matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)").matches;
const GAP = 14;
const MARGIN = 12;

/**
 * Wires the preview to every `.hrow[data-id]` inside `root`. `disabled` (an event is open) hides it.
 */
export default function RowPreview({
  root,
  byId,
  disabled,
}: {
  root: React.RefObject<HTMLElement | null>;
  byId: Map<string, UpnextEvent>;
  disabled: boolean;
}) {
  const [target, setTarget] = useState<{ id: string; row: HTMLElement } | null>(null);
  const [shown, setShown] = useState<string | null>(null); // the id whose content is in the card
  const card = useRef<HTMLDivElement>(null);
  const visible = useRef(false);
  const placed = useRef<string | null>(null); // the id the card last showed
  const hideT = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rowOf = (t: EventTarget | null) =>
      t instanceof Element ? (t.closest(".hrow[data-id]") as HTMLElement | null) : null;
    const show = (row: HTMLElement) => {
      if (!canPeek()) return;
      window.clearTimeout(hideT.current);
      setTarget({ id: row.dataset.id!, row });
    };
    const hide = (now = false) => {
      window.clearTimeout(hideT.current);
      if (now) setTarget(null);
      else hideT.current = window.setTimeout(() => setTarget(null), 70);
    };
    const over = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      const r = rowOf(ev.target);
      if (r) show(r);
    };
    const out = (ev: PointerEvent) => {
      const r = rowOf(ev.target);
      if (r && !(ev.relatedTarget instanceof Node && r.contains(ev.relatedTarget))) hide();
    };
    const focusIn = (ev: FocusEvent) => {
      const r = rowOf(ev.target);
      if (r && ev.target instanceof Element && ev.target.matches(":focus-visible")) show(r);
      else hide();
    };
    const focusOut = (ev: FocusEvent) => {
      if (!rowOf(ev.relatedTarget)) hide();
    };
    const gone = () => hide(true);
    el.addEventListener("pointerover", over);
    el.addEventListener("pointerout", out);
    el.addEventListener("focusin", focusIn);
    el.addEventListener("focusout", focusOut);
    el.addEventListener("pointerdown", gone);
    window.addEventListener("scroll", gone, { passive: true });
    window.addEventListener("resize", gone);
    return () => {
      window.clearTimeout(hideT.current);
      el.removeEventListener("pointerover", over);
      el.removeEventListener("pointerout", out);
      el.removeEventListener("focusin", focusIn);
      el.removeEventListener("focusout", focusOut);
      el.removeEventListener("pointerdown", gone);
      window.removeEventListener("scroll", gone);
      window.removeEventListener("resize", gone);
    };
  }, [root]);

  const active = disabled ? null : target;
  const event = active ? byId.get(active.id) : undefined;

  // keep the last content while the card fades out
  if (event && shown !== event.id) setShown(event.id);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    if (!active || !event) {
      el.classList.remove("on");
      visible.current = false;
      return;
    }
    const row = active.row;
    const anchor = (row.closest(".grp") as HTMLElement | null) ?? row;
    const A = anchor.getBoundingClientRect();
    const R = row.getBoundingClientRect();
    const W = el.offsetWidth, H = el.offsetHeight;
    let x = A.right + GAP;
    let side = "left";
    if (x + W > innerWidth - MARGIN) {
      x = A.left - GAP - W;
      side = "right";
    }
    if (x < MARGIN) x = Math.min(innerWidth - W - MARGIN, R.right + GAP); // last resort: beside the row itself
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-h")) || 72) + MARGIN;
    const y = Math.max(top, Math.min(R.top + R.height / 2 - H / 2, innerHeight - H - MARGIN));
    const was = visible.current;
    // swapping rows while the card is up: the new content fades in as the card glides
    if (was && placed.current !== event.id) el.firstElementChild?.classList.add("peek-in");
    placed.current = event.id;
    el.style.setProperty("--po", side);
    if (!was) el.classList.add("jump");
    el.style.setProperty("--px", `${Math.round(x)}px`);
    el.style.setProperty("--py", `${Math.round(y)}px`);
    if (!was) {
      void el.offsetWidth; // place it before it fades in, so it doesn't fly across the screen
      el.classList.remove("jump");
    }
    el.classList.add("on");
    visible.current = true;
  }, [active, event, shown]);

  const e = shown ? byId.get(shown) : undefined;
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="home-peek" ref={card} aria-hidden="true">
      {e && (
        <div key={e.id}>
          <Media event={e} eager sizes="240px" heroLink={`.hrow-link[href*="event=${e.id}"]`} />
          <div className="peek-b">
            <div className="peek-t">
              <span className="time">{whenText(e)}</span>
            </div>
            <div className="peek-n">{e.title}</div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

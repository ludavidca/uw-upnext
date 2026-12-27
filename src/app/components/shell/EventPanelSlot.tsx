"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addTransitionType, startTransition, useCallback, useEffect, useRef } from "react";
import { eventHref } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import EventPanel from "../event/EventPanel";
import { usePanelState } from "./heroMorph";

const CLOSE_MS = 320; // the close transition (globals.css, "event panel transitions"), then the URL follows
/** CLOSE_MS at the page's view-transition pace (`--vt` in globals.css); reduced motion keeps the short close. */
function closeDelay() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return CLOSE_MS;
  const vt = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--vt"));
  return CLOSE_MS * (vt > 0 ? vt : 1);
}

/**
 * The single place that opens the event panel: reads `?event=<id>` on any page and renders
 * <EventPanel> (owned by src/app/components/event/). Views link with `eventHref(...)`; they never
 * render the panel themselves. Mounted once in the layout, inside <Suspense>.
 *
 * Closing steps back through the history entries the panel added (so browser Back and the close button
 * agree); a panel opened from a pasted link closes by replacing the URL instead. Back/forward can't run a
 * view transition (React skips them on popstate), so the close button first hides the panel inside one,
 * letting the hero fly back into its picture, and steps the history once that has played.
 */
export default function EventPanelSlot() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { status, byId } = useEvents();
  const id = params.get("event");
  const { dismissed, setDismissed } = usePanelState();
  const timer = useRef(0);

  // How many history entries the open panel has pushed (0 for a direct load). Each entry remembers its
  // own count in history.state, so Back/Forward land on the right number.
  const depth = useRef(0);
  const seen = useRef(false);
  useEffect(() => {
    const stored = (window.history.state as { __evDepth?: unknown } | null)?.__evDepth;
    if (!id) depth.current = 0;
    else if (typeof stored === "number") depth.current = stored;
    else depth.current = seen.current ? depth.current + 1 : 0;
    seen.current = true;
    if (id && stored !== depth.current) {
      window.history.replaceState({ ...window.history.state, __evDepth: depth.current }, "", window.location.href);
    }
  }, [id]);

  // The URL caught up (or moved on to another event): forget the dismissal and any pending step back.
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!id) setDismissed(null);
  }, [id, setDismissed]);

  const leave = useCallback(() => {
    if (depth.current > 0) {
      const n = depth.current;
      depth.current = 0;
      window.history.go(-n);
    } else {
      router.replace(eventHref(pathname, params, null), { scroll: false });
    }
  }, [router, pathname, params]);

  const close = useCallback(() => {
    if (!id) return;
    if (!("startViewTransition" in document)) return leave();
    startTransition(() => {
      addTransitionType("evp-close");
      setDismissed(id);
    });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(leave, closeDelay());
  }, [id, leave, setDismissed]);

  if (!id || dismissed === id) return null;
  return <EventPanel id={id} event={byId.get(id) ?? null} loading={status === "loading"} onClose={close} />;
}

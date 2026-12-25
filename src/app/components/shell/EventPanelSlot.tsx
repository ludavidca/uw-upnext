"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { eventHref } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import EventPanel from "../event/EventPanel";

/**
 * The single place that opens the event panel: reads `?event=<id>` on any page and renders
 * <EventPanel> (owned by src/app/components/event/). Views link with `eventHref(...)`; they never
 * render the panel themselves. Mounted once in the layout, inside <Suspense>.
 *
 * Closing steps back through the history entries the panel added (so browser Back and the close button
 * agree); a panel opened from a pasted link closes by replacing the URL instead.
 */
export default function EventPanelSlot() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { status, byId } = useEvents();
  const id = params.get("event");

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

  const close = useCallback(() => {
    if (depth.current > 0) {
      const n = depth.current;
      depth.current = 0;
      window.history.go(-n);
    } else {
      router.replace(eventHref(pathname, params, null), { scroll: false });
    }
  }, [router, pathname, params]);

  if (!id) return null;
  return <EventPanel id={id} event={byId.get(id) ?? null} loading={status === "loading"} onClose={close} />;
}

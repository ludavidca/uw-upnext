"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { eventHref } from "@/lib/routes";
import { useEvents } from "@/lib/useEvents";
import EventPanel from "../event/EventPanel";

/**
 * The single place that opens the event panel: reads `?event=<id>` on any page and renders
 * <EventPanel> (owned by src/app/components/event/). Views link with `eventHref(...)`; they never
 * render the panel themselves. Mounted once in the layout, inside <Suspense>.
 */
export default function EventPanelSlot() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { status, byId } = useEvents();
  const id = params.get("event");
  const close = useCallback(() => router.push(eventHref(pathname, params, null), { scroll: false }), [router, pathname, params]);

  if (!id) return null;
  return <EventPanel id={id} event={byId.get(id) ?? null} loading={status === "loading"} onClose={close} />;
}

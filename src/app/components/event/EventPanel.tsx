"use client";
// STUB, owned by phase 2c (event panel). Replace the body; keep the props.
// On desktop the panel overlays the page from the right (never reflows the grid); on phones it's a sheet.
import { useEffect } from "react";
import type { UpnextEvent } from "@/lib/events";
import { timeRange, longDay } from "@/lib/dates";
import Icon from "../shell/Icon";

export interface EventPanelProps {
  /** The `?event=` value. */
  id: string;
  /** Null while loading, or when the id isn't in the data. */
  event: UpnextEvent | null;
  loading: boolean;
  onClose: () => void;
}

export default function EventPanel({ event, loading, onClose }: EventPanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      role="dialog"
      aria-label={event ? event.title : "Event"}
      className="fixed inset-x-3 bottom-3 z-40 rounded-card bg-bg p-5 shadow-2 desk:inset-x-auto desk:bottom-auto desk:right-4 desk:top-[calc(var(--topbar-h)+16px)] desk:w-[420px]"
    >
      <button type="button" className="btn btn-quiet float-right !min-h-9 !px-3" onClick={onClose} aria-label="Close">
        <Icon name="x" small />
      </button>
      {event ? (
        <>
          <p className="text-sm font-bold text-ink-2">
            {longDay(event.start)} · {timeRange(event.start, event.end)}
          </p>
          <h2 className="display mt-1 text-xl">{event.title}</h2>
          <p className="mt-1 text-muted">
            {event.handle} · {event.location}
          </p>
          <a className="link-u mt-3 inline-block" href={event.instagramUrl} target="_blank" rel="noopener noreferrer">
            View on Instagram
          </a>
        </>
      ) : (
        <p className="font-bold text-muted">{loading ? "Loading event…" : "That event isn’t on UW Upnext."}</p>
      )}
    </aside>
  );
}

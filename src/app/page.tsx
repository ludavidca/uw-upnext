"use client";
// Home. Phase 2a builds the view in src/app/components/home/ and renders it here.
import { featured, homeGroups } from "@/lib/events";
import { useEvents } from "@/lib/useEvents";

export default function HomePage() {
  const { status, events } = useEvents();
  const groups = status === "ready" ? homeGroups(events) : [];
  return (
    <section aria-labelledby="page-h">
      <h1 id="page-h" className="sticker display text-[21px]">Home</h1>
      <p className="mt-4 font-semibold text-muted">
        {status === "ready"
          ? `${events.length} events · ${featured(events).length} featured · ${groups.map((g) => `${g.title} ${g.events.length}`).join(" · ")}`
          : status === "error"
            ? "Couldn’t load events."
            : "Loading events…"}
      </p>
    </section>
  );
}

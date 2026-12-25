"use client";
// Search: /search?q=. Phase 2c builds results in src/app/components/search/ and renders them here.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useEvents } from "@/lib/useEvents";
import { searchEvents } from "@/lib/search";

function SearchSkeleton() {
  const q = useSearchParams().get("q")?.trim() ?? "";
  const { status, events } = useEvents();
  return (
    <section aria-labelledby="page-h">
      <h1 id="page-h" className="display text-[21px]">{q ? `Results for “${q}”` : "Search"}</h1>
      <p className="mt-2 font-semibold text-muted">
        {!q ? "Type in the search box to find events." : status === "ready" ? `${searchEvents(events, q).length} matching events` : "Loading events…"}
      </p>
    </section>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchSkeleton />
    </Suspense>
  );
}

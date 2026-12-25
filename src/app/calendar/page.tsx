"use client";
// Calendar: /calendar?view=day|week|month&date=YYYY-MM-DD.
// Phase 2b builds the views in src/app/components/calendar/ and renders them here.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { longDay } from "@/lib/dates";
import { parseCalendarParams } from "@/lib/routes";

function CalendarSkeleton() {
  const { view, date } = parseCalendarParams(useSearchParams());
  return (
    <section aria-labelledby="page-h">
      <h1 id="page-h" className="display text-[21px]">Calendar</h1>
      <p className="mt-2 font-semibold text-muted">
        {view[0].toUpperCase() + view.slice(1)} view · {longDay(date)}
      </p>
    </section>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={null}>
      <CalendarSkeleton />
    </Suspense>
  );
}

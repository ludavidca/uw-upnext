// Calendar: /calendar?view=day|week|month&date=YYYY-MM-DD. The views live in src/app/components/calendar/.
import { Suspense } from "react";
import CalendarView from "../components/calendar/CalendarView";

export default function CalendarPage() {
  // CalendarView reads useSearchParams, so it needs a Suspense boundary for static rendering
  return (
    <Suspense fallback={null}>
      <CalendarView />
    </Suspense>
  );
}

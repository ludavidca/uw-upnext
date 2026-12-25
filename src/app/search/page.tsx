import type { Metadata } from "next";
import { Suspense } from "react";
import SearchPageView from "../components/search/SearchPageView";

export const metadata: Metadata = { title: "Search · UW Upnext" };

// The view reads ?q= on the client (useSearchParams), so it sits inside Suspense.
export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchPageView />
    </Suspense>
  );
}

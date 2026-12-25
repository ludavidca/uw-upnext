"use client";
// /search?q=: the full search view. The field is the source of truth while typing; the URL follows it
// (replaceState, so typing doesn't stack history) and re-seeds it on back/forward or a new link.
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import SearchView from "./SearchView";

export default function SearchPageView() {
  const params = useSearchParams();
  const router = useRouter();
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const [seen, setSeen] = useState(urlQ);
  const [written, setWritten] = useState(urlQ); // the last ?q= this field wrote itself
  if (seen !== urlQ) {
    setSeen(urlQ);
    if (urlQ !== written) setQ(urlQ); // back/forward or a new link: take the URL's query
  }
  const [chips, setChips] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const onQ = (next: string) => {
    setQ(next);
    const p = new URLSearchParams(window.location.search);
    if (next.trim()) p.set("q", next.trim());
    else p.delete("q");
    const s = p.toString();
    setWritten(next.trim());
    window.history.replaceState(window.history.state, "", s ? `/search?${s}` : "/search");
  };

  useEffect(() => {
    if (!urlQ && !new URLSearchParams(window.location.search).get("event")) input.current?.focus({ preventScroll: true });
    // focus once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancel = () => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  };

  return (
    <section className="sr-pagewrap" aria-labelledby="search-h">
      <h1 id="search-h" className="sr-only">Search</h1>
      <SearchView variant="page" q={q} onQ={onQ} chips={chips} onChips={setChips} inputRef={input} onCancel={cancel} />
    </section>
  );
}

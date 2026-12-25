"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { searchHref } from "@/lib/routes";
import Icon from "./Icon";

/** Desktop top-bar search: submits to /search?q=. "/" focuses it from anywhere (on phones it opens /search). */
export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = pathname === "/search" ? params.get("q") ?? "" : "";
  const [q, setQ] = useState(current);
  const [shown, setShown] = useState(current); // re-sync the field when the URL's query changes
  if (shown !== current) {
    setShown(current);
    setQ(current);
  }
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        if (input.current && input.current.offsetParent !== null) input.current.focus();
        else router.push(searchHref());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <form
      role="search"
      className="searchfield"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(searchHref(q));
      }}
    >
      <Icon name="search" small />
      <input
        ref={input}
        type="search"
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search events, clubs, buildings"
        aria-label="Search events"
        autoComplete="off"
        enterKeyHint="search"
      />
      <kbd className="kbd" aria-hidden="true">/</kbd>
    </form>
  );
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { pageTypes, searchHref } from "@/lib/routes";
import SearchPalette from "../search/SearchPalette";
import Icon from "./Icon";

/**
 * Desktop top-bar search: opens the search palette. "/" or Cmd/Ctrl-K open it from anywhere; on the
 * /search page they focus that page's field instead, and on phones (no top-bar field) they open /search.
 */
export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => {
    // Focus goes back to the button before the palette unmounts, so a pick that opens the event panel
    // records the button as its opener (and the panel then takes focus itself).
    button.current?.focus({ preventScroll: true });
    setOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if (!((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)))) return;
      e.preventDefault();
      const pageField = document.querySelector<HTMLInputElement>(".sr-page input[type=search]");
      if (pageField) pageField.focus();
      else if (button.current && button.current.offsetParent !== null) setOpen(true);
      else router.push(searchHref(), { transitionTypes: pageTypes(pathname, "/search") });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, pathname]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className="searchfield"
        onClick={() => {
          const pageField = pathname === "/search" && document.querySelector<HTMLInputElement>(".sr-page input[type=search]");
          if (pageField) pageField.focus();
          else setOpen(true);
        }}
        aria-haspopup="dialog"
      >
        <Icon name="search" small />
        <span className="searchfield-label">Search events, clubs, buildings</span>
        <kbd className="kbd" aria-hidden="true">/</kbd>
      </button>
      {open && <SearchPalette onClose={close} />}
    </>
  );
}

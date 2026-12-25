"use client";
// Desktop search palette (⌘K, "/", or the top-bar field): the event panel's raised surface over the same
// veil. Results open the event panel on the current page.
import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "../event/useFocusTrap";
import SearchView from "./SearchView";

export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [chips, setChips] = useState<string[]>([]);
  useFocusTrap(box);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="sp-ov">
      <div className="sp-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={box} className="sp-panel" role="dialog" aria-modal="true" aria-label="Search events">
        <SearchView variant="palette" q={q} onQ={setQ} chips={chips} onChips={setChips} inputRef={input} onPick={onClose} />
      </div>
    </div>
  );
}

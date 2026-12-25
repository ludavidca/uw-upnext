"use client";
import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/** Keeps Tab and Shift-Tab inside `ref` while mounted. Mouse clicks elsewhere still work. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const root = ref.current;
      if (e.key !== "Tab" || !root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el.getClientRects().length > 0,
      );
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const a = document.activeElement as HTMLElement | null;
      const inside = !!a && root.contains(a);
      if (e.shiftKey && (!inside || a === first || a === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || a === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ref]);
}

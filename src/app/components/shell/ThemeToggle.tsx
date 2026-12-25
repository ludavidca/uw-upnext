"use client";
import { useEffect, useSyncExternalStore } from "react";
import { THEME_COLORS, THEME_KEY } from "./ThemeScript";

type Theme = "light" | "dark";

const stored = (): Theme | null => {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
};
const system = (): Theme => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

let fadeTimer: ReturnType<typeof setTimeout> | undefined;
function apply(t: Theme, animate: boolean) {
  const d = document.documentElement;
  if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    d.classList.add("theme-anim");
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => d.classList.remove("theme-anim"), 260);
  }
  d.setAttribute("data-theme", t);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[t]);
}

// The source of truth is <html data-theme> (set before paint by ThemeScript); watch it.
function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
const current = (): Theme => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

/** Sun/moon toggle. Persists the choice; with no choice saved it follows the system setting live. */
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, current, () => null); // null on the server

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onSystem = (e: MediaQueryListEvent) => !stored() && apply(e.matches ? "dark" : "light", true);
    const onStorage = (e: StorageEvent) => e.key === THEME_KEY && apply(stored() ?? system(), false);
    mq.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystem);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next: Theme = current() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    apply(next, true);
  };

  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="themebtn"
      aria-label="Dark mode"
      aria-pressed={theme ? dark : undefined}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
    >
      <svg className="t-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
      <svg className="t-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  );
}

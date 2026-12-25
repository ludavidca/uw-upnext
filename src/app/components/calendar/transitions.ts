// View-transition types for calendar links (see calendar.css). Next's <Link transitionTypes> tags the
// navigation; the <ViewTransition> around the calendar body maps each type to a CSS animation.
// Browser back/forward doesn't animate (React skips view transitions on popstate).
export type CalMotion = "fwd" | "back" | "zin" | "zout";

export const navTypes = (m: CalMotion) => [`cal-${m}`];

/** enter/exit/update maps for <ViewTransition>: only calendar navigations animate. */
export const CAL_VT = {
  "cal-fwd": "cal-fwd",
  "cal-back": "cal-back",
  "cal-zin": "cal-zin",
  "cal-zout": "cal-zout",
  default: "none",
} as const;

/** Month -> day: remember where the tapped cell sits inside the calendar body, so the day view
 *  grows out of that point. Stored as CSS variables on <html>, which the transition pseudos inherit. */
export function setZoomOrigin(cell: Element) {
  const body = cell.closest(".cal-body");
  if (!body) return;
  const c = cell.getBoundingClientRect();
  const b = body.getBoundingClientRect();
  const root = document.documentElement.style;
  root.setProperty("--cal-zx", `${Math.round(c.left + c.width / 2 - b.left)}px`);
  root.setProperty("--cal-zy", `${Math.round(c.top + c.height / 2 - b.top)}px`);
}

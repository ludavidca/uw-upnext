"use client";
// The event panel, opened by `?event=<id>` (mounted once by shell/EventPanelSlot).
// Desktop: a raised panel floating over the right of the page, over a click-through veil, so the page
// never reflows and clicking another row behind it switches events. Phone: a bottom sheet.
import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { withoutOldDates } from "@/lib/descriptions";
import { NOW, isNow, isPast, longDay, sameDay, timeRange, TODAY, type UpnextEvent } from "@/lib/events";
import { clubHref, googleCalendarUrl, icsHref, outlookCalendarUrl } from "@/lib/club";
import Icon from "../shell/Icon";
import EventMedia from "./EventMedia";
import ClubAvatar from "./ClubAvatar";
import { useFocusTrap } from "./useFocusTrap";

export interface EventPanelProps {
  /** The `?event=` value. */
  id: string;
  /** Null while loading, or when the id isn't in the data. */
  event: UpnextEvent | null;
  loading: boolean;
  onClose: () => void;
}

const isPhone = () => window.matchMedia("(max-width: 899px)").matches;

function whenPill(e: UpnextEvent) {
  if (isNow(e)) return <span className="pill">Happening now</span>;
  if (isPast(e)) return <span className="pill evp-pill-grey">Ended</span>;
  const m = Math.round((e.start.getTime() - NOW.getTime()) / 60000);
  if (m < 180) {
    const h = Math.floor(m / 60), mm = m % 60;
    return <span className="pill">Starts {m < 60 ? `in ${m} min` : `in ${h} h${mm ? ` ${mm} min` : ""}`}</span>;
  }
  if (sameDay(e.start, TODAY)) return <span className="pill">Tonight</span>;
  return null;
}

export default function EventPanel({ id, event, loading, onClose }: EventPanelProps) {
  const sheet = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [toast, setToast] = useState<{ msg: string; n: number } | null>(null);

  const close = onClose; // the slot animates the close (a view transition) and then fixes the URL

  useFocusTrap(sheet);

  // On open and on every switch: remember what opened it (the row behind, if it has focus), move focus in,
  // and start the new event from the top.
  useEffect(() => {
    const a = document.activeElement as HTMLElement | null;
    if (a && a !== document.body && !sheet.current?.contains(a)) opener.current = a;
    sheet.current?.focus({ preventScroll: true });
    scroller.current?.scrollTo({ top: 0 });
  }, [id]);

  // Close (unmount): return focus to the opener, or to a link for the last event in the page behind.
  const lastId = useRef(id);
  useEffect(() => {
    lastId.current = id;
  }, [id]);
  useEffect(() => {
    const root = sheet.current;
    const op = opener;
    const last = lastId;
    return () => {
      const a = document.activeElement;
      const focusWasOurs = !a || a === document.body || !a.isConnected || !!root?.contains(a);
      if (!focusWasOurs) return;
      requestAnimationFrame(() => {
        const sel = `main a[href*="event=${CSS.escape(encodeURIComponent(last.current))}"]`;
        const back = (op.current?.isConnected ? op.current : null) ?? document.querySelector<HTMLElement>(sel);
        back?.focus({ preventScroll: true });
      });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".sp-ov")) return;
      e.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Phone: the sheet covers the page, so hold its scroll (phones use overlay scrollbars: nothing reflows).
  useEffect(() => {
    if (!isPhone()) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share && isPhone()) {
      try {
        await navigator.share({ title: event?.title ?? "UW Upnext", url });
      } catch {
        /* dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast({ msg: "Link copied", n: Date.now() });
    } catch {
      setToast({ msg: "Couldn’t copy the link. Copy it from the address bar.", n: Date.now() });
    }
  };

  const isWusa = event?.account === "WUSA";

  return (
    <>
      {/* The veil and the panel enter and leave in a view transition (globals.css, "event panel
          transitions"); the hero inside is a shared element. */}
      <ViewTransition enter="evp-veil-in" exit="evp-veil-out" default="none">
        <div className="evp-veil" onClick={close} aria-hidden="true" />
      </ViewTransition>
      <ViewTransition enter="evp-in" exit="evp-out" default="none">
      <article
        ref={sheet}
        className="evp"
        role="dialog"
        aria-modal="true"
        aria-labelledby={event ? "evp-title" : undefined}
        aria-label={event ? undefined : "Event"}
        tabIndex={-1}
      >
        <div className="evp-top">
          <span className="evp-grab" aria-hidden="true" />
          <button type="button" className="evp-chip" onClick={close} aria-label="Close">
            <Icon name="x" className="evp-ico-desk" />
            <Icon name="down" className="evp-ico-phone" />
          </button>
          {event && (
            <button type="button" className="evp-chip" onClick={share} aria-label="Share event">
              <Icon name="share" />
            </button>
          )}
        </div>

        {event ? (
          <>
            <div className="evp-scroll" ref={scroller}>
              <EventMedia key={event.id} event={event} variant="hero" eager />
              <p className="evp-when">
                <span>
                  {longDay(event.start)}
                  {event.start.getFullYear() !== TODAY.getFullYear() ? `, ${event.start.getFullYear()}` : ""}
                </span>
                <span className="evp-time tabular">{timeRange(event.start, event.end)}</span>
                {whenPill(event)}
              </p>
              <h2 id="evp-title" className="evp-title">{event.title}</h2>
              <Link className="evp-club" href={clubHref(event.account)}>
                <ClubAvatar account={event.account} image={event.image} id={event.id} size="sm" />
                <span className="evp-cn">{event.handle}</span>
                <span className="evp-cv">
                  Club page
                  <Icon name="right" small />
                </span>
              </Link>
              <div className="evp-fact">
                <Icon name="pin" />
                <div>
                  <b>{event.location}</b>
                  {event.locationMissing && <span>Check the club’s {isWusa ? "event page" : "Instagram post"}</span>}
                </div>
              </div>
              {event.description && <p className="evp-desc">{withoutOldDates(event.description)}</p>}
              {event.categories.length > 0 && (
                <ul className="evp-cats" aria-label="Categories">
                  {event.categories.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
              <details className="evp-addcal">
                <summary>
                  <Icon name="cal" small />
                  Add to calendar
                  <Icon name="down" small className="evp-caret" />
                </summary>
                <div className="evp-calrows" role="group" aria-label="Add to a calendar">
                  <a className="evp-calrow" href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
                    <span className="evp-cal-ic"><Icon name="cal" /></span>Google Calendar
                    <span className="evp-r">New tab <Icon name="ext" small /></span>
                  </a>
                  <a className="evp-calrow" href={outlookCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
                    <span className="evp-cal-ic"><Icon name="cal" /></span>Outlook
                    <span className="evp-r">New tab <Icon name="ext" small /></span>
                  </a>
                  <a className="evp-calrow" href={icsHref(event)} download={`${event.title.replace(/[^\w -]/g, "").slice(0, 60) || "event"}.ics`}>
                    <span className="evp-cal-ic"><Icon name="cal" /></span>Apple Calendar
                    <span className="evp-r">.ics file</span>
                  </a>
                </div>
              </details>
            </div>
            <div className="evp-foot">
              <a className="btn btn-primary evp-ig" href={event.instagramUrl} target="_blank" rel="noopener noreferrer">
                {isWusa ? "View event on wusa.ca" : "View post on Instagram"}
                <Icon name="ext" small />
              </a>
            </div>
          </>
        ) : (
          <div className="evp-scroll evp-missing">
            {loading ? (
              <>
                <div className="evp-sk evp-sk-hero" />
                <div className="evp-sk evp-sk-line" style={{ width: "46%" }} />
                <div className="evp-sk evp-sk-title" />
                <p className="sr-only" role="status">Loading event…</p>
              </>
            ) : (
              <div role="status">
                <h2 className="evp-title">That event isn’t on UW Upnext</h2>
                <p className="evp-desc">The link may be from an older version of the site, or the post was removed.</p>
                <div className="evp-missing-actions">
                  <button type="button" className="btn btn-quiet" onClick={close}>
                    Close
                  </button>
                  <Link className="btn btn-quiet" href="/search">
                    Search events
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </article>
      </ViewTransition>
      {toast && (
        <div key={toast.n} className="evp-toast" role="status">
          <Icon name="check" />
          <span>{toast.msg}</span>
        </div>
      )}
    </>
  );
}

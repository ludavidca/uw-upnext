import Link from "next/link";

/** The hand-drawn U·W mark (wider W, no dot) + "Upnext", exactly as the prototype draws it. */
export default function Logo() {
  return (
    <Link className="logo" href="/" aria-label="UW Upnext, home">
      <svg className="mark" viewBox="2.3 3.3 43.4 20.4" aria-hidden="true">
        <path d="M4 5v10a7 7 0 0 0 14 0V5" />
        <path d="M23 5l5 17 5.5-11.5 5.5 11.5 5-17" />
      </svg>
      <span className="wordmark">Upnext</span>
    </Link>
  );
}

import Link from "next/link";

/** The hand-drawn U·W mark (wider W, no dot) + "Upnext", exactly as the prototype draws it. The U's ink is as
 *  wide as the wordmark's U; pathLength lets the load intro draw each stroke. */
export default function Logo({ types }: { types?: string[] }) {
  return (
    <Link className="logo" href="/" aria-label="UW Upnext, home" transitionTypes={types}>
      <svg className="mark" viewBox="4 5 47.4 17" aria-hidden="true">
        <path className="m-u" pathLength={1} d="M4 5v8.6a8.4 8.4 0 0 0 16.8 0V5" />
        <path className="m-w" pathLength={1} d="M29.6 5l5.3 17 5.6-11.5 5.6 11.5 5.3-17" />
      </svg>
      <span className="wordmark">Upnext</span>
    </Link>
  );
}

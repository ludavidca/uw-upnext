"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { pageTypes } from "@/lib/routes";
import Icon, { type IconName } from "./Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/calendar", label: "Calendar", icon: "cal" },
  { href: "/search", label: "Search", icon: "search" },
];

/** Phone-only floating nav. One yellow pill slides between tabs; hidden at 900px and up. */
export default function BottomNav() {
  const pathname = usePathname();
  const active = ITEMS.findIndex((i) => i.href === pathname);
  const [ready, setReady] = useState(false); // enable the slide only after first paint
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <nav
      className={`bnav ${ready ? "ready" : ""} ${active < 0 ? "no-ind" : ""}`}
      style={{ "--bi": Math.max(active, 0) } as CSSProperties}
      aria-label="Main"
    >
      <span className="bnav-pill" aria-hidden="true" />
      {ITEMS.map((i, n) => (
        <Link key={i.href} href={i.href} aria-current={n === active ? "page" : undefined} transitionTypes={pageTypes(pathname, i.href)}>
          <Icon name={i.icon} />
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

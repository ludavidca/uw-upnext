"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { pageTypes } from "@/lib/routes";
import Logo from "./Logo";
import SearchBox from "./SearchBox";
import ThemeToggle from "./ThemeToggle";
import TopDate from "./TopDate";

const TABS = [
  { href: "/", label: "Home" },
  { href: "/calendar", label: "Calendar" },
];

/** Sticky top bar: logo, Home/Calendar tabs and search (desktop), today's date (phone), theme toggle.
 *  On phone /search it steps aside so the search field comes first, as in the prototype. */
export default function TopBar() {
  const pathname = usePathname();
  return (
    <header className={`topbar${pathname === "/search" ? " on-search" : ""}`}>
      <div className="topbar-in">
        <Logo types={pageTypes(pathname, "/")} />
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined} transitionTypes={pageTypes(pathname, t.href)}>
              {t.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<div className="searchfield" aria-hidden="true" />}>
          <SearchBox />
        </Suspense>
        <TopDate />
        <ThemeToggle />
      </div>
    </header>
  );
}

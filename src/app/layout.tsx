import type { Metadata, Viewport } from "next";
import { Nunito, Unbounded } from "next/font/google";
import { Suspense, ViewTransition } from "react";
import { preload } from "react-dom";
import { Analytics } from "@vercel/analytics/react";
import { EventsProvider } from "@/lib/useEvents";
import { PAGE_VT } from "@/lib/routes";
import { PanelProvider } from "./components/shell/heroMorph";
import TopBar from "./components/shell/TopBar";
import BottomNav from "./components/shell/BottomNav";
import EventPanelSlot from "./components/shell/EventPanelSlot";
import ThemeScript, { THEME_COLORS } from "./components/shell/ThemeScript";
import Intro, { IntroScript } from "./components/shell/Intro";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], weight: ["500", "600", "700", "800", "900"], variable: "--font-nunito" });
const unbounded = Unbounded({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-unbounded" });

export const metadata: Metadata = {
  title: "UW Upnext",
  description: "What's on at the University of Waterloo tonight, tomorrow and this weekend: club events from Instagram, in one calendar.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME_COLORS.light, // the theme script and toggle keep this in step with the theme
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Every view needs the events, and the Featured posters (the LCP) can't start until they arrive:
  // fetch them from the first byte of HTML rather than after hydration.
  preload("/events.json", { as: "fetch", crossOrigin: "anonymous" });
  return (
    // data-theme is set by ThemeScript before paint, so the server markup can't match it
    <html lang="en" className={`${nunito.variable} ${unbounded.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
        <IntroScript />
      </head>
      <body>
        <EventsProvider>
          <PanelProvider>
            <TopBar />
            {/* Home, Calendar and Search slide in their tab order (types from the tab links) */}
            <ViewTransition update={PAGE_VT} enter="none" exit="none" default="none">
              <main className="app-main">{children}</main>
            </ViewTransition>
            <BottomNav />
            <Suspense fallback={null}>
              <EventPanelSlot />
            </Suspense>
          </PanelProvider>
        </EventsProvider>
        <Intro />
        <Analytics />
      </body>
    </html>
  );
}

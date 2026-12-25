import type { Metadata, Viewport } from "next";
import { Nunito, Unbounded } from "next/font/google";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/react";
import { EventsProvider } from "@/lib/useEvents";
import TopBar from "./components/shell/TopBar";
import BottomNav from "./components/shell/BottomNav";
import EventPanelSlot from "./components/shell/EventPanelSlot";
import ThemeScript, { THEME_COLORS } from "./components/shell/ThemeScript";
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
  return (
    // data-theme is set by ThemeScript before paint, so the server markup can't match it
    <html lang="en" className={`${nunito.variable} ${unbounded.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <EventsProvider>
          <TopBar />
          <main className="app-main">{children}</main>
          <BottomNav />
          <Suspense fallback={null}>
            <EventPanelSlot />
          </Suspense>
        </EventsProvider>
        <Analytics />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import {Suspense} from "react";
import {SidePanel} from "@/components/side-panel";
import {SettingsBridge} from "@/components/personal";
import BottomNav from "@/components/bottom-nav";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SEJM ON — Włącz się w decyzje",
  description:
    "Obywatelska aplikacja do śledzenia ustaw, obrad i głosowań w Sejmie RP.",
  applicationName: "SejmON",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SejmON",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    apple: "/icon-192x192.png",
  },
};

// Bez blokady powiększania: WCAG 1.4.4 wymaga, by tekst dało się
// powiększyć do 200% — osoby słabowidzące robią to gestem na telefonie.
export const viewport: Viewport = {
  themeColor: "#080F1D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body className="bg-navy-950 font-sans text-white antialiased">
        <a href="#tresc" className="skip-link">
          Przejdź do treści
        </a>
        <div className="shell">
          <SettingsBridge/>
          <BottomNav />
          <main id="tresc" tabIndex={-1}>{children}</main>
          <aside className="context"><Suspense fallback={<div className="panel animate-pulse h-44"/>}><SidePanel/></Suspense></aside>
        </div>
      </body>
    </html>
  );
}

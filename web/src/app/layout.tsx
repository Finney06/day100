import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Doto, Funnel_Display, Funnel_Sans, Geist_Mono } from "next/font/google";
import { FxProbe } from "@/components/FxProbe";
import { DISPLAY_BOOT } from "@/lib/display";
import "./globals.css";

const display = Funnel_Display({
  variable: "--font-funnel-display",
  subsets: ["latin"],
  display: "swap",
});

const sans = Funnel_Sans({
  variable: "--font-funnel-sans",
  subsets: ["latin"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/** Dot-matrix face, used only for the "100" in the wordmark. */
const dot = Doto({
  variable: "--font-doto",
  subsets: ["latin"],
  weight: ["800", "900"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

const description =
  "On Dec 21, gno.land turns 100 days old. See the story of your first 100 days: your first move, what you shipped, the realms you used most, and the kind of builder you are. Built from public chain data.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Day 100 · Your first 100 days on gno.land",
    template: "%s · Day 100",
  },
  description,
  applicationName: "Day 100",
  openGraph: {
    type: "website",
    siteName: "Day 100",
    title: "Day 100 · Your first 100 days on gno.land",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Day 100 · Your first 100 days on gno.land",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#02070a",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The boot script sets data-fx on <html> before the first paint, from the viewer's
    // display settings; React then leaves that attribute alone.
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable} ${dot.variable}`}
      data-fx="full"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_BOOT }} />
      </head>
      <body className="min-h-dvh bg-void text-mist antialiased">
        {children}
        <FxProbe />
        <Analytics />
      </body>
    </html>
  );
}

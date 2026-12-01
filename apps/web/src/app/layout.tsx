import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AuthHashHandler } from "@/components/auth/AuthHashHandler";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { PageTracker } from "@/components/analytics/PageTracker";
import { NotInAdmin, PublicOnly } from "@/components/layout/PublicOnly";

// Fonts ship with the site (src/app/fonts, SIL Open Font License) instead of being fetched
// from Google at build time, which made deploys fail when that download hiccupped.
const geistSans = localFont({
  src: "./fonts/geist-latin-wght-normal.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

const fraunces = localFont({
  src: [
    { path: "./fonts/fraunces-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/fraunces-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Jua Institute · Learning that reaches every village",
  description:
    "Jua Institute brings AI-tutored learning to rural Kenya. No trip to town, no internet bundle, no laptop of your own.",
  openGraph: {
    title: "Jua Institute · Learning that reaches every village",
    description: "AI-tutored learning that comes to the village. Our first hub is open in Ogwedhi, Kisumu County.",
    images: ["/brand/jua-logo.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthErrorBanner />
        <AuthHashHandler />
        <PageTracker />
        {children}
        <PublicOnly>
          <SiteFooter />
        </PublicOnly>
        <NotInAdmin>
          <ChatWidget />
        </NotInAdmin>
      </body>
    </html>
  );
}

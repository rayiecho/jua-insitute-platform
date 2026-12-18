import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AuthHashHandler } from "@/components/auth/AuthHashHandler";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { PageTracker } from "@/components/analytics/PageTracker";
import { NotInAdmin, PublicOnly } from "@/components/layout/PublicOnly";
import { ApplyFloat } from "@/components/site/ApplyFloat";
import { JsonLd, SITE_URL, organizationJsonLd } from "@/lib/seo";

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
  // Only code lessons use it: not loaded ahead on every page (saves data on slow phones).
  preload: false,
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
  metadataBase: new URL(SITE_URL),
  title: { default: "Jua Institute | AI-tutored learning hubs in rural Kenya", template: "%s · Jua Institute" },
  description:
    "Jua Institute brings AI-tutored learning to rural Kenya. Learners use our computers, our learning app and an AI tutor at a Jua hub in their own village, starting in Ogwedhi, Kisumu County. No trip to town, no internet bundle, no laptop of your own.",
  applicationName: "Jua Institute",
  keywords: ["Jua Institute", "Jua", "AI tutor", "rural education Kenya", "digital skills Kenya", "computer classes Kisumu", "Muhoroni", "Ogwedhi", "IT Fundamentals", "Google Workspace course", "learning hub", "edtech Africa"],
  authors: [{ name: "Jua Institute", url: SITE_URL }],
  creator: "Jua Institute",
  publisher: "Jua Institute",
  alternates: { canonical: "./" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: {
    type: "website",
    siteName: "Jua Institute",
    locale: "en_KE",
    url: SITE_URL,
    title: "Jua Institute | AI-tutored learning hubs in rural Kenya",
    description: "AI-tutored learning that comes to the village. Our first hub is open in Ogwedhi, Kisumu County, Kenya.",
    images: ["/brand/jua-logo.jpg"],
  },
  twitter: { card: "summary", title: "Jua Institute", description: "AI-tutored learning hubs in rural Kenya." },
  // Search Console / Bing Webmaster ownership checks: set these build-time variables in GitHub.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "o0rjBu5XqXrOHMTbbip4ScULr6inYeBHMhFXMLUEreY",
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* A page opened just as a new version goes live can point at script files that no longer exist, so
            its buttons never start. Reload once (online, at most every 5 minutes) to get the new version. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `addEventListener('error',function(e){var t=e.target,s=t&&(t.src||t.href)||'';if(!/\\/_next\\/static\\//.test(s)||!navigator.onLine)return;try{var k='jua-reloaded',l=+sessionStorage.getItem(k)||0;if(Date.now()-l<3e5)return;sessionStorage.setItem(k,String(Date.now()))}catch(_){return}location.reload()},true);`,
          }}
        />
        <AuthErrorBanner />
        <AuthHashHandler />
        <PageTracker />
        <JsonLd data={organizationJsonLd()} />
        {children}
        <PublicOnly>
          <SiteFooter />
          <ApplyFloat />
        </PublicOnly>
        <NotInAdmin>
          <ChatWidget />
        </NotInAdmin>
      </body>
    </html>
  );
}

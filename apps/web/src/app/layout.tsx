import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AuthHashHandler } from "@/components/auth/AuthHashHandler";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { PageTracker } from "@/components/analytics/PageTracker";
import { NotInAdmin, PublicOnly } from "@/components/layout/PublicOnly";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600"],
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

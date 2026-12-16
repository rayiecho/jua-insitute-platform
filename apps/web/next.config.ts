import path from "node:path";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // @opennextjs/cloudflare bundles from .next/standalone — without this,
  // Next.js never produces that directory and the OpenNext build fails
  // looking for pages-manifest.json inside it (confirmed via a real failed
  // CI run, 2026-08-23).
  output: "standalone",
  // CI (and some local setups) resolve `next` from the monorepo root's
  // hoisted node_modules, not apps/web's — Turbopack's own workspace-root
  // auto-detection was landing on apps/web instead, breaking module
  // resolution entirely (confirmed via a real failed GitHub Actions run,
  // 2026-08-22). Pointing it at the actual repo root fixes resolution.
  turbopack: {
    root: path.join(__dirname, "../.."),
  },
  // Security headers on every response (2026-12-13 hardening). Kept compatible with what the site uses:
  // the camera and microphone (AI tutor, office hours), card payments, and pages shown inside our own sites.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(self), usb=(), interest-cohort=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.juainstitute.tech; base-uri 'self'; object-src 'none'; form-action 'self' https://*.juainstitute.tech https://juainstitute.tech https://checkout.paystack.com https://*.paystack.co" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
    ];
  },
};

export default nextConfig;

// Only affects local `next dev` — lets Cloudflare bindings (env vars, etc.)
// resolve correctly in dev without needing a full `wrangler dev` run. No
// effect on the actual Vercel or Cloudflare production builds.
// Local `next dev` only: it starts Cloudflare's local bindings. During `next build` (CI) it would need
// a Cloudflare login for the remote AI binding (Workers AI is always remote) and the build fails.
if (process.env.NODE_ENV === 'development') initOpenNextCloudflareForDev();

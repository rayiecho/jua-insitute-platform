// The Worker that serves Jua: the Next.js app built by OpenNext (.open-next/worker.js), with one
// addition in front. Public pages that look the same for every visitor who is not signed in (the
// home page, Programs, Apply, About…) are kept at Cloudflare's edge for a few minutes, so village
// phones get them at once instead of waiting 1–4 seconds while the page is built again.
//
// Never kept: anything for a signed-in browser (a session cookie), staff or learner pages, private
// links (/apply/offer/…, /apply/letter/…), any address with a query string, Next.js's in-app
// navigation requests, and any answer that is not a plain 200 HTML page or that sets a cookie.
// Changes made in Admin reach these pages within CACHE_SECONDS.
// Built by `opennextjs-cloudflare build` before wrangler bundles this file (worker.ts is left out of tsconfig).
import handler from './.open-next/worker.js';
// Durable Object classes OpenNext may need.
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

type Ctx = { waitUntil(p: Promise<unknown>): void; passThroughOnException?(): void };
type Next = { fetch(request: Request, env: unknown, ctx: Ctx): Promise<Response> };

const CACHE_SECONDS = 300;
const SITE_HOST = 'juainstitute.tech';
const PUBLIC_PAGES =
  /^\/(?:|about|programs|programs\/[a-z0-9-]+|apply|scholarships|faq|contact|support|careers|get-involved|volunteer|financial-aid|hubs|hubs\/[a-z0-9-]+|privacy|terms|p\/[a-z0-9-]+)$/;
const SIGNED_IN = /(?:^|;\s*)(?:jua_session|jua_in|jua_view_as|sb-[a-z0-9]+-auth-token(?:\.\d+)?)=/;

function cacheable(request: Request, url: URL) {
  if (request.method !== 'GET' || url.hostname !== SITE_HOST) return false;
  if (url.search || !PUBLIC_PAGES.test(url.pathname.replace(/\/$/, '') || '/')) return false;
  if (request.headers.get('rsc') || request.headers.get('next-router-prefetch') || request.headers.get('next-action')) return false;
  return !SIGNED_IN.test(request.headers.get('cookie') ?? '');
}

export default {
  async fetch(request: Request, env: unknown, ctx: Ctx): Promise<Response> {
    const next = handler as Next;
    const url = new URL(request.url);
    if (!cacheable(request, url)) return next.fetch(request, env, ctx);

    const cache = (caches as unknown as { default: Cache }).default;
    // Each deploy keeps its own copies: a page saved before a deploy points at style and script files
    // the new deploy no longer has, so it must never be served after it.
    const version = (env as { CF_VERSION_METADATA?: { id?: string } }).CF_VERSION_METADATA?.id ?? 'dev';
    const key = new Request(`${url.origin}${url.pathname}?__v=${version}`, { method: 'GET' });
    const hit = await cache.match(key).catch(() => undefined);
    if (hit) {
      const res = new Response(hit.body, hit);
      // Browsers still ask again every time; only the edge keeps the copy.
      res.headers.set('cache-control', 'private, no-cache');
      res.headers.set('x-jua-cache', 'hit');
      return res;
    }

    const res = await next.fetch(request, env, ctx);
    const html = (res.headers.get('content-type') ?? '').includes('text/html');
    if (res.status === 200 && html && !res.headers.has('set-cookie')) {
      const copy = new Response(res.clone().body, res);
      copy.headers.set('cache-control', `public, max-age=${CACHE_SECONDS}`);
      ctx.waitUntil(cache.put(key, copy).catch(() => undefined));
      const out = new Response(res.body, res);
      out.headers.set('x-jua-cache', 'miss');
      return out;
    }
    return res;
  },
};

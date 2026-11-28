import { NextResponse } from 'next/server';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * The one place access rules live for API routes. Every route that reads or
 * changes data through the service-role client must check one of these first,
 * because the service role bypasses the database's own row-level security.
 */

/** The only account with admin access (also used by the /admin layout). */
export const ADMIN_EMAIL = 'r.ayiecho@alustudent.com';

export async function getSessionUser() {
  // Local design previews only: `JUA_DEV_ADMIN=1 next dev` views admin pages
  // as the admin without an email code. Dead in production: NODE_ENV is
  // always "production" in a deployed build, so this branch never runs there.
  if (process.env.NODE_ENV === 'development' && process.env.JUA_DEV_ADMIN === '1') {
    return { id: 'dev-admin', email: ADMIN_EMAIL } as unknown as Awaited<ReturnType<Awaited<ReturnType<typeof createServerSupabaseClient>>['auth']['getUser']>>['data']['user'];
  }
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export const isAdmin = (email: string | null | undefined) => (email ?? '').toLowerCase() === ADMIN_EMAIL;

/** Signed-in learner (or admin). Returns the user, or a 401 response to send back. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { user: null, denied: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) } as const;
  return { user, denied: null } as const;
}

/** The admin only. Returns the user, or a 401/403 response to send back. */
export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) return { user: null, denied: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) } as const;
  if (!isAdmin(user.email)) return { user: null, denied: NextResponse.json({ error: 'Not authorized.' }, { status: 403 }) } as const;
  return { user, denied: null } as const;
}

/**
 * Best-effort per-visitor rate limit for public endpoints that cost money
 * (e.g. the website assistant's LLM calls). Kept in memory per Worker
 * instance: it will not stop a determined attacker across many instances,
 * but it stops a single page or script from hammering the endpoint.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimited(request: Request, key: string, max: number, windowMs: number): boolean {
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown';
  const id = `${key}:${ip}`;
  const now = Date.now();
  const b = buckets.get(id);
  if (!b || b.resetAt < now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
    return false;
  }
  b.count++;
  return b.count > max;
}

/**
 * For admin pages (server components). The /admin layout shows a sign-in
 * screen, but Next.js does not re-run layouts on client navigation, so each
 * page must also check before it reads any data.
 */
export async function assertAdminPage() {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    notFound();
  }
  return user!;
}

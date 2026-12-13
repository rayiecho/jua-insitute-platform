import { NextResponse } from 'next/server';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * The one place access rules live for API routes. Every route that reads or
 * changes data through the service-role client must check one of these first,
 * because the service role bypasses the database's own row-level security.
 */

import { cache } from 'react';
import { cookies } from 'next/headers';
import { ADMIN_EMAIL, isAdminEmail } from './admin-email';
import { createAdminClient } from '@/lib/supabase/admin';
import { has, isRole, type Access, type Role } from './roles';
export { ADMIN_EMAIL };
export const VIEW_AS_COOKIE = 'jua_view_as';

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

export const isAdmin = isAdminEmail;

/** Signed-in learner (or admin). Returns the user, or a 401 response to send back. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { user: null, denied: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) } as const;
  return { user, denied: null } as const;
}

/** A person's staff access: the super admin (the owner), or the roles in staff_members. Null for everyone else. */
export const staffAccess = cache(async (email: string | null | undefined): Promise<Access | null> => {
  const e = (email ?? '').toLowerCase();
  if (!e) return null;
  if (isAdmin(e)) {
    // "View as": the super admin sees the staff area exactly as one role does, until they switch back.
    const v = (await cookies()).get(VIEW_AS_COOKIE)?.value;
    return isRole(v) ? { email: e, super: false, roles: [v], name: null, viewAs: v } : { email: e, super: true, roles: [], name: null };
  }
  const db = createAdminClient();
  const [{ data, error }, { data: fac }] = await Promise.all([
    db.from('staff_members').select('name, roles, active').eq('email', e).maybeSingle(),
    // A facilitator (Admin -> Live learning -> Facilitators, or the Facilitator role) has the facilitator area.
    db.from('facilitators').select('name').eq('email', e).eq('active', true).maybeSingle(),
  ]);
  const roles: Role[] = (!error && data?.active ? ((data.roles ?? []) as unknown[]).filter(isRole) : []).filter((r) => r !== 'facilitator');
  if (fac) roles.push('facilitator');
  return roles.length ? { email: e, super: false, roles, name: data?.name ?? fac?.name ?? null } : null;
});

/**
 * Staff API routes. With no role named, only the super admin passes; otherwise the super admin
 * and anyone holding one of the roles. Returns the user, or a 401/403 response to send back.
 */
export async function requireAdmin(need?: Role | Role[]) {
  const user = await getSessionUser();
  if (!user) return { user: null, access: null, denied: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) } as const;
  const access = await staffAccess(user.email);
  if (!has(access, need)) return { user: null, access: null, denied: NextResponse.json({ error: 'Not authorized.' }, { status: 403 }) } as const;
  return { user, access: access!, denied: null } as const;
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
export async function assertAdminPage(need?: Role | Role[]) {
  const user = await getSessionUser();
  if (!user || !has(await staffAccess(user.email), need)) {
    notFound();
  }
  return user!;
}

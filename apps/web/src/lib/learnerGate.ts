import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';

/**
 * Who may use the learning app (decided 2026-12-13): staff, and learners ADMITTED to the Jua Programme,
 * which is after every step, payment or scholarship included. Signing up alone gives no access:
 * everyone else sees where their application stands and how to apply.
 */
export type GateApp = { status: string; token: string; cohort: string; award: string | null } | null;

export const learnerGate = cache(async () => {
  const user = await getSessionUser();
  if (!user) return { user: null, ok: false as const, staff: false, app: null as GateApp };
  if (await staffAccess(user.email)) return { user, ok: true as const, staff: true, app: null as GateApp };
  const admin = createAdminClient();
  const email = (user.email ?? '').toLowerCase();
  const { data } = await admin
    .from('programme_applications')
    .select('status, token, cohort, award, user_id, email')
    .or(`user_id.eq.${user.id}${email ? `,email.eq.${email}` : ''}`)
    .order('created_at', { ascending: false })
    .limit(5);
  const rows = (data ?? []) as (NonNullable<GateApp> & { user_id: string | null; email: string })[];
  const admitted = rows.find((a) => a.status === 'admitted' && (a.user_id === user.id || (!a.user_id && a.email?.toLowerCase() === email)));
  const latest = admitted ?? rows[0] ?? null;
  return { user, ok: !!admitted, staff: false, app: latest ? { status: latest.status, token: latest.token, cohort: latest.cohort, award: latest.award } : null };
});

/** For API routes that cost money or open learning: true when this signed-in person may learn. */
export async function mayLearn() {
  const g = await learnerGate();
  return g.ok;
}

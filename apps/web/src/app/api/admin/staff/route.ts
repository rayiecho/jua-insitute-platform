import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { isAdminEmail } from '@/lib/auth/admin-email';
import { createAdminClient } from '@/lib/supabase/admin';
import { EMAIL_RE, tryEmail } from '@/lib/portal/core';
import { ADMIN_ORIGIN } from '@/lib/supabase/cookie-domain';
import { ROLES, ROLE_KEYS } from '@/lib/auth/roles';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Staff & roles: the super admin only adds, changes and removes staff. */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin();
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = text(b.email, 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return bad('Write a valid email address.');
  if (isAdminEmail(email)) return bad('That is the super admin account: it always has every role.');
  const admin = createAdminClient();

  if (b.action === 'save') {
    const roles = ROLE_KEYS.filter((r) => b[`role_${r}`] === 'on' || b[`role_${r}`] === true);
    if (!roles.length) return bad('Choose at least one role.');
    const { data: before } = await admin.from('staff_members').select('email, active').eq('email', email).maybeSingle();
    const { error } = await admin.from('staff_members').upsert({ email, name: text(b.name, 120) || null, roles, active: true, added_by: user.email, updated_at: new Date().toISOString() });
    if (error) return bad('Not saved. Has migration 0032 been run?', 500);
    // The Facilitator role is their facilitator profile (learners book them; Live learning assigns programmes).
    const { data: fac } = await admin.from('facilitators').select('id, active').eq('email', email).maybeSingle();
    if (roles.includes('facilitator')) {
      if (!fac) await admin.from('facilitators').insert({ email, name: text(b.name, 120) || email.split('@')[0], role: 'Facilitator', active: true });
      else if (!fac.active) await admin.from('facilitators').update({ active: true }).eq('id', fac.id);
    } else if (fac?.active) await admin.from('facilitators').update({ active: false }).eq('id', fac.id);
    if (!before?.active) {
      const list = roles.map((r) => `- ${ROLES[r].label}: ${ROLES[r].about}`).join('\n');
      const where = `${ADMIN_ORIGIN}/admin/login`;
      await tryEmail(email, 'You have staff access at Jua Institute', `Hello${b.name ? ` ${text(b.name, 60).split(' ')[0]}` : ''},\n\nYou now have staff access at Jua Institute:\n\n${list}\n\nSign in with this email address (we send you a short code): ${where}\n\nJua Institute`);
    }
    return NextResponse.json({ ok: true, message: before ? 'Roles saved.' : 'Added. We emailed them how to sign in.' });
  }
  if (b.action === 'remove') {
    const { error } = await admin.from('staff_members').upsert({ email, active: false, roles: [], updated_at: new Date().toISOString() });
    await admin.from('facilitators').update({ active: false }).eq('email', email);
    return error ? bad('Not saved.', 500) : NextResponse.json({ ok: true, message: 'Access removed.' });
  }
  return bad('Unknown action.');
}

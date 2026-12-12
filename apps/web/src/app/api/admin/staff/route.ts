import { NextResponse } from 'next/server';
import { ADMIN_EMAIL, requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { EMAIL_RE, tryEmail } from '@/lib/portal/core';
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
  if (email === ADMIN_EMAIL) return bad('That is the super admin account: it always has every role.');
  const admin = createAdminClient();

  if (b.action === 'save') {
    const roles = ROLE_KEYS.filter((r) => b[`role_${r}`] === 'on' || b[`role_${r}`] === true);
    if (!roles.length) return bad('Choose at least one role.');
    const { data: before } = await admin.from('staff_members').select('email, active').eq('email', email).maybeSingle();
    const { error } = await admin.from('staff_members').upsert({ email, name: text(b.name, 120) || null, roles, active: true, added_by: user.email, updated_at: new Date().toISOString() });
    if (error) return bad('Not saved. Has migration 0032 been run?', 500);
    if (!before?.active) {
      const list = roles.map((r) => `- ${ROLES[r].label}: ${ROLES[r].about}`).join('\n');
      const where = roles.length === 1 && roles[0] === 'reviewer' ? 'https://juainstitute.tech/review' : 'https://juainstitute.tech/admin/login';
      await tryEmail(email, 'You have staff access at Jua Institute', `Hello${b.name ? ` ${text(b.name, 60).split(' ')[0]}` : ''},\n\nYou now have staff access at Jua Institute:\n\n${list}\n\nSign in with this email address (we send you a short code): ${where}\n\nJua Institute`);
    }
    return NextResponse.json({ ok: true, message: before ? 'Roles saved.' : 'Added. We emailed them how to sign in.' });
  }
  if (b.action === 'remove') {
    const { error } = await admin.from('staff_members').update({ active: false, roles: [], updated_at: new Date().toISOString() }).eq('email', email);
    return error ? bad('Not saved.', 500) : NextResponse.json({ ok: true, message: 'Access removed.' });
  }
  return bad('Unknown action.');
}

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ADMIN_EMAIL } from '@/lib/auth/admin-email';
import { fullName, tryEmail } from '@/lib/portal/core';
import { KIND_LABEL, doing, kenyaTime, type ErrorRow } from '@/lib/learnerErrors';

const HOUR = 3600_000;

/**
 * Every 10 minutes (apps/cron-worker): emails staff the problems learners hit that nobody has been told
 * about yet, grouped (one bug for 30 learners is one line, not 30 emails). The same problem is emailed at
 * most once an hour. A dropped connection counts only when it happened at least 3 times.
 * Problems a learner reported themselves were already emailed (api/errors).
 */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const admin = createAdminClient();
  const hourAgo = new Date(Date.now() - HOUR).toISOString();
  const [{ data: waiting, error }, { data: recent }] = await Promise.all([
    admin.from('app_errors').select('*').is('alerted_at', null).is('resolved_at', null).order('created_at', { ascending: true }).limit(3000),
    admin.from('app_errors').select('fingerprint').gte('alerted_at', hourAgo).limit(3000),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const told = new Set((recent ?? []).map((r) => (r as { fingerprint: string }).fingerprint));

  const groups = new Map<string, ErrorRow[]>();
  for (const r of (waiting ?? []) as ErrorRow[]) {
    if (told.has(r.fingerprint)) continue;
    groups.set(r.fingerprint, [...(groups.get(r.fingerprint) ?? []), r]);
  }
  const due = [...groups.values()].filter((g) => g[0].kind !== 'network' || g.length >= 3);
  if (!due.length) return NextResponse.json({ ok: true, emailed: 0 });
  due.sort((a, b) => Number(b.some((r) => r.blocking)) - Number(a.some((r) => r.blocking)) || b.length - a.length);

  const userIds = [...new Set(due.flat().map((r) => r.user_id).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  for (let i = 0; i < userIds.length; i += 100) {
    const { data } = await admin.from('platform_users').select('id, first_name, last_name, email').in('id', userIds.slice(i, i + 100));
    for (const u of data ?? []) names.set(u.id as string, fullName(u) || (u.email as string));
  }

  const shown = due.slice(0, 25);
  const lines = shown.map((g, i) => {
    const r = g[g.length - 1];
    const people = [...new Set(g.map((x) => x.user_id).filter(Boolean))] as string[];
    const who = people.length ? `${people.length} learner${people.length === 1 ? '' : 's'} (${people.slice(0, 3).map((id) => names.get(id) ?? 'a learner').join(', ')}${people.length > 3 ? `, +${people.length - 3} more` : ''})` : 'visitors not signed in';
    const span = g.length > 1 ? `${kenyaTime(g[0].created_at)} to ${kenyaTime(r.created_at)}` : kenyaTime(r.created_at);
    const reported = g.filter((x) => x.complaint_id).length;
    return [
      `${i + 1}. ${KIND_LABEL[r.kind] ?? 'A problem'} while ${doing(r.action, r.page)}${g.some((x) => x.blocking) ? ' (it stopped the learner)' : ''}`,
      `   ${g.length} time${g.length === 1 ? '' : 's'}, ${who}, ${span} Kenya time${reported ? `; ${reported} reported it` : ''}`,
      `   Page: ${r.page ?? '-'}${r.action ? `   Request: ${r.action}${r.status ? ` (HTTP ${r.status})` : ''}` : ''}`,
      r.message ? `   Error: ${r.message.slice(0, 240)}` : '',
      r.device ? `   Device: ${r.device}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  });
  const n = due.length;
  await tryEmail(
    ADMIN_EMAIL,
    `Jua: learners hit ${n === 1 ? 'a problem' : `${n} problems`} in the learning app`,
    `The learning app sensed ${n === 1 ? 'this problem' : 'these problems'} in the last few minutes:\n\n${lines.join('\n\n')}${n > shown.length ? `\n\n...and ${n - shown.length} more.` : ''}\n\nSee them all and mark them fixed: https://admins.juainstitute.tech/admin/issues\nYou get at most one email an hour about the same problem. Learners who send a report are emailed to you at once.`,
  );
  const ids = due.flat().map((r) => r.id);
  const now = new Date().toISOString();
  for (let i = 0; i < ids.length; i += 100) await admin.from('app_errors').update({ alerted_at: now }).in('id', ids.slice(i, i + 100));
  return NextResponse.json({ ok: true, emailed: n, rows: ids.length });
}

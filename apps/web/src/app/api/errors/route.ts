import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { ADMIN_EMAIL } from '@/lib/auth/admin-email';
import { fullName, notify, one, tryEmail } from '@/lib/portal/core';
import { KIND_LABEL, deviceOf, doing, fingerprint, kenyaTime, pathOnly, recordError, type Captured, type ErrorKind } from '@/lib/learnerErrors';

const STAFF = 'https://admins.juainstitute.tech';

/**
 * Problems the learning app senses by itself (components/app/ErrorWatch.tsx, app/error.tsx).
 *  - { errors: [...] }: keep them (sent in groups by /api/cron/issues).
 *  - { report: { text, error } }: the learner tells us what happened. It becomes a Support complaint
 *    (answered from Admin → Complaints, seen on their Support page) and is emailed to staff at once.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { errors?: Captured[]; report?: { text?: string; error?: Captured } } | null;
  if (!body) return NextResponse.json({ error: 'Nothing sent.' }, { status: 400 });
  const user = await getSessionUser().catch(() => null);
  const ua = request.headers.get('user-agent');
  const admin = createAdminClient();

  if (body.report) {
    if (!user) return NextResponse.json({ error: 'Please sign in again, then send this. Or write to info@juainstitute.tech.' }, { status: 401 });
    if (await rateLimited(request, 'error-report', 6, 60 * 60_000)) return NextResponse.json({ error: 'You have sent several reports. Our team has them and will get back to you.' }, { status: 429 });
    const e: Captured = { kind: 'crash', ...(body.report.error ?? {}) };
    e.page = pathOnly(e.page);
    const said = typeof body.report.text === 'string' ? body.report.text.trim().slice(0, 2000) : '';
    const what = doing(e.action, e.page);

    const { data: complaint, error } = await admin
      .from('complaints')
      .insert({ user_id: user.id, category: 'Technical problem', subject: `Problem while ${what}`.slice(0, 140), body: said || 'Reported from the pop-up, without a message.' })
      .select('id')
      .single();
    if (error || !complaint) return NextResponse.json({ error: 'We could not send this. Please try again, or write to info@juainstitute.tech.' }, { status: 500 });
    const complaintId = (complaint as { id: string }).id;

    // Link the report to the error the app already kept (same learner, same problem, last 15 minutes), or keep it now.
    const since = new Date(Date.now() - 15 * 60_000).toISOString();
    const fp = fingerprint({ kind: e.kind, message: e.message, page: e.page, action: e.action });
    const { data: seen } = await admin.from('app_errors').select('id').eq('user_id', user.id).eq('fingerprint', fp).gte('created_at', since).is('complaint_id', null).order('created_at', { ascending: false }).limit(1);
    const now = new Date().toISOString();
    if (seen?.[0]) await admin.from('app_errors').update({ complaint_id: complaintId, alerted_at: now }).eq('id', (seen[0] as { id: string }).id);
    else await recordError(admin, e, { userId: user.id, ua, complaintId, alerted: true });

    const [{ data: me }, { data: profile }, { data: enrol }] = await Promise.all([
      admin.from('platform_users').select('first_name, last_name, email').eq('id', user.id).maybeSingle(),
      admin.from('learner_profiles').select('phone, location').eq('user_id', user.id).maybeSingle(),
      admin.from('enrollments').select('course:courses(title)').eq('user_id', user.id).limit(3),
    ]);
    const name = (me && fullName(me)) || user.email || 'A learner';
    const programmes = (enrol ?? []).map((x) => one((x as { course: { title: string } | { title: string }[] | null }).course)?.title).filter(Boolean).join(', ');
    const p = profile as { phone: string | null; location: string | null } | null;
    await tryEmail(
      ADMIN_EMAIL,
      `Learner needs help: ${name}, problem while ${what}`,
      [
        `${name} hit a problem in the learning app and asked for help.`,
        '',
        `In their words: ${said || '(no message: they only pressed Send)'}`,
        '',
        `Learner: ${name}`,
        `Email: ${me?.email ?? user.email ?? ''}`,
        p?.phone ? `Phone: ${p.phone}` : 'Phone: not given',
        programmes ? `Programme: ${programmes}` : '',
        p?.location ? `Location: ${p.location}` : '',
        '',
        `What happened: ${KIND_LABEL[e.kind as ErrorKind] ?? 'A problem'} while ${what}`,
        `Page: ${e.page}`,
        e.action ? `Request: ${e.action}${e.status ? ` (HTTP ${e.status})` : ''}` : '',
        e.message ? `Error: ${String(e.message).slice(0, 300)}` : '',
        `Device: ${deviceOf(ua)}`,
        `Time: ${kenyaTime(now)} (Kenya time)`,
        '',
        `Answer them (it goes to their Support page and notifications): ${STAFF}/admin/complaints`,
        `All learner issues: ${STAFF}/admin/issues`,
      ]
        .filter((l, i, a) => l !== '' || a[i - 1] !== '')
        .join('\n'),
    );
    await notify(admin, user.id, 'We got your report', 'Our team is looking at the problem you hit. Our answer will appear on your Support page.', '/dashboard/support').catch(() => {});
    return NextResponse.json({ ok: true });
  }

  const list = Array.isArray(body.errors) ? body.errors.slice(0, 20) : [];
  if (!list.length) return NextResponse.json({ ok: true });
  if (await rateLimited(request, 'errors', 60, 10 * 60_000)) return NextResponse.json({ ok: true, kept: 0 });
  let kept = 0;
  for (const e of list) if (e && typeof e === 'object' && (await recordError(admin, e, { userId: user?.id ?? null, ua }))) kept++;
  return NextResponse.json({ ok: true, kept });
}

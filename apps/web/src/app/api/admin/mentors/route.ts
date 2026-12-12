import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { notify, tryEmail } from '@/lib/portal/core';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Staff connect a learner's request to someone from the mentor and coach pool, or close it. */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('learning');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = text(b.id, 40);
  const status = text(b.status, 10);
  if (!id || !['open', 'matched', 'closed'].includes(status)) return NextResponse.json({ error: 'Choose a request and a status.' }, { status: 400 });
  const matched = text(b.matched_with, 200);
  const note = text(b.note, 1000);
  if (status === 'matched' && !matched) return NextResponse.json({ error: 'Write who the learner is connected with.' }, { status: 400 });
  const admin = createAdminClient();
  const { data: row, error } = await admin.from('mentor_requests').update({ status, matched_with: matched || null, note: note || null, updated_at: new Date().toISOString() }).eq('id', id).select('user_id, kind, topic, status').maybeSingle();
  if (error || !row) return NextResponse.json({ error: 'Not saved.' }, { status: 500 });
  if (status === 'matched' && b.tell === true) {
    const msg = `We have connected you with ${matched} for "${row.topic}".${note ? `\n\n${note}` : ''}`;
    await notify(admin, row.user_id, `Your ${row.kind} request`, msg, '/dashboard/mission');
    const { data: u } = await admin.from('platform_users').select('email').eq('id', row.user_id).maybeSingle();
    if (u?.email) await tryEmail(u.email, `Jua: your ${row.kind} request`, `${msg}\n\nOpen your Mission builder: https://elearn.juainstitute.tech/dashboard/mission`);
  }
  return NextResponse.json({ ok: true });
}

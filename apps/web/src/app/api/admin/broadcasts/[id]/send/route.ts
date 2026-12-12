import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { personalise } from '@/lib/email/audience';
import { sendEmail } from '@/lib/email/send';

/** Sends the next small batch of a message to many people (one email each). The admin page calls this until nothing is left. */
const BATCH = 12;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin('communications');
  if (denied) return denied;
  const { id } = await params;
  const admin = createAdminClient();

  const { data: b } = await admin.from('email_broadcasts').select('id, subject, body, sent, failed, total').eq('id', id).maybeSingle();
  if (!b) return NextResponse.json({ error: 'Message not found.' }, { status: 404 });
  const { data: batch } = await admin.from('email_broadcast_recipients').select('id, email, first_name').eq('broadcast_id', id).eq('status', 'pending').limit(BATCH);

  const sentIds: string[] = [];
  const failures: { id: string; error: string }[] = [];
  for (const r of batch ?? []) {
    try {
      await sendEmail({ to: r.email, subject: personalise(b.subject, r), text: personalise(b.body, r) });
      sentIds.push(r.id);
    } catch (e) {
      failures.push({ id: r.id, error: (e as Error).message.slice(0, 300) });
      // The whole service refusing (keys, unverified domain) will not get better by trying the rest now.
      if (/refused the email: (4\d\d|.*(not verified|security token|signature|credential))/i.test((e as Error).message) && !sentIds.length) break;
    }
  }
  const now = new Date().toISOString();
  if (sentIds.length) await admin.from('email_broadcast_recipients').update({ status: 'sent', sent_at: now }).in('id', sentIds);
  for (const f of failures) await admin.from('email_broadcast_recipients').update({ status: 'failed', error: f.error }).eq('id', f.id);

  const { count: remaining } = await admin.from('email_broadcast_recipients').select('id', { count: 'exact', head: true }).eq('broadcast_id', id).eq('status', 'pending');
  const sent = b.sent + sentIds.length;
  const failed = b.failed + failures.length;
  const stuck = failures.length > 0 && sentIds.length === 0;
  await admin
    .from('email_broadcasts')
    .update({ sent, failed, ...(remaining === 0 ? { status: 'done', finished_at: now } : {}) })
    .eq('id', id);
  return NextResponse.json({ sent, failed, total: b.total, remaining: remaining ?? 0, stopped: stuck ? failures[0].error : null });
}

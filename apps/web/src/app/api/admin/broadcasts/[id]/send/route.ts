import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { personalise } from '@/lib/email/audience';
import { sendEmail } from '@/lib/email/send';
import { pushInBackground, pushToUsers } from '@/lib/push';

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
  // Recipients who are learners also get it as an announcement in the app and as a pop-up on their devices.
  const sentEmails = (batch ?? []).filter((r) => sentIds.includes(r.id)).map((r) => r.email.toLowerCase());
  if (sentEmails.length) {
    const { data: learners } = await admin.from('platform_users').select('id').in('email', sentEmails).is('archived_at', null);
    const ids = (learners ?? []).map((l) => l.id as string);
    if (ids.length) {
      const plain = personalise(b.body, { email: '', first_name: '' } as Parameters<typeof personalise>[1]).replace(/\s+/g, ' ').trim();
      await admin.from('notifications').insert(ids.map((user_id) => ({ user_id, title: personalise(b.subject, { email: '', first_name: '' } as Parameters<typeof personalise>[1]), body: plain.slice(0, 300), href: '/dashboard' })));
      await pushInBackground(pushToUsers(admin, ids, { title: b.subject, body: plain.slice(0, 200), url: '/dashboard' }));
    }
  }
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

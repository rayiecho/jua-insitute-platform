import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { INBOX_ADDRESS, sendEmail } from '@/lib/email/send';

const STATUSES = ['new', 'reviewing', 'interview', 'accepted', 'declined'];

/**
 * Team applications: email an applicant straight from their application (sent from info@, in the Jua
 * email layout), saved in the Inbox in the same conversation as anything else with them, and
 * optionally moving the application to a new status in the same step.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('admissions');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { id?: string; subject?: string; text?: string; status?: string };
  const subject = (b.subject ?? '').trim().slice(0, 200);
  const text = (b.text ?? '').trim().slice(0, 10000);
  if (!subject || text.length < 10) return NextResponse.json({ error: 'Write a subject and a message.' }, { status: 400 });
  const admin = createAdminClient();
  const { data: app } = await admin.from('staff_applications').select('id, email, status').eq('id', String(b.id ?? '')).maybeSingle();
  if (!app) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
  const to = app.email.toLowerCase();

  // Keep one conversation per applicant in the Inbox: answer under the latest email with them.
  const { data: last } = await admin
    .from('inbox_emails')
    .select('id, thread_id, message_id, references_header')
    .or(`to_address.eq.${to},from_address.eq.${to}`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  let sent;
  try {
    sent = await sendEmail({ to, subject, text, inReplyTo: last?.message_id ?? null, references: last?.references_header ?? null });
  } catch (e) {
    return NextResponse.json({ error: `Not sent: ${(e as Error).message}` }, { status: 502 });
  }
  const id = crypto.randomUUID();
  await admin.from('inbox_emails').insert({
    id,
    thread_id: last?.thread_id ?? last?.id ?? id,
    direction: 'out',
    message_id: sent.messageId,
    alt_message_id: sent.ownMessageId,
    in_reply_to: last?.message_id ?? null,
    references_header: [last?.references_header, last?.message_id].filter(Boolean).join(' ') || null,
    from_address: INBOX_ADDRESS,
    from_name: 'Jua Institute',
    to_address: to,
    subject,
    body: text,
    status: 'read',
    sent_by: user.email,
  });
  const status = STATUSES.includes(b.status ?? '') && b.status !== app.status ? b.status! : null;
  if (status) await admin.from('staff_applications').update({ status }).eq('id', app.id);
  return NextResponse.json({ ok: true, message: `Sent to ${to}${status ? ` and moved to "${status}"` : ''}.` });
}

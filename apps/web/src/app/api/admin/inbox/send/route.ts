import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { INBOX_ADDRESS, sendEmail } from '@/lib/email/send';

/**
 * Admin Inbox: reply to an email (replyToId) or write a new one (to). Sent from info@ via
 * Amazon SES and saved in the same conversation, so the other person's answer threads under it.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('communications');
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { replyToId?: string; to?: string; subject?: string; text?: string };
  const text = body.text?.trim();
  if (!text) return NextResponse.json({ error: 'Write a message first.' }, { status: 400 });

  const admin = createAdminClient();
  let to = body.to?.trim() ?? '';
  let subject = body.subject?.trim() ?? '';
  let threadId: string | null = null;
  let inReplyTo: string | null = null;
  let references: string | null = null;

  if (body.replyToId) {
    const { data: orig } = await admin
      .from('inbox_emails')
      .select('id, thread_id, direction, message_id, references_header, from_address, reply_to, to_address, subject')
      .eq('id', body.replyToId)
      .maybeSingle();
    if (!orig) return NextResponse.json({ error: 'That email no longer exists.' }, { status: 404 });
    threadId = orig.thread_id ?? orig.id;
    inReplyTo = orig.message_id;
    references = orig.references_header;
    to ||= orig.direction === 'in' ? orig.reply_to || orig.from_address : orig.to_address;
    const s = orig.subject?.trim() || '';
    subject ||= /^re:/i.test(s) ? s : `Re: ${s || 'your message'}`;
  }
  if (!to) return NextResponse.json({ error: 'Who is it to? Add an email address.' }, { status: 400 });
  if (!subject) return NextResponse.json({ error: 'Add a subject.' }, { status: 400 });

  let sent;
  try {
    sent = await sendEmail({ to, subject, text, inReplyTo, references });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }

  const id = crypto.randomUUID();
  const { error } = await admin.from('inbox_emails').insert({
    id,
    thread_id: threadId ?? id,
    direction: 'out',
    message_id: sent.messageId,
    alt_message_id: sent.ownMessageId,
    in_reply_to: inReplyTo,
    references_header: [references, inReplyTo].filter(Boolean).join(' ') || null,
    from_address: INBOX_ADDRESS,
    from_name: 'Jua Institute',
    to_address: to.toLowerCase(),
    subject,
    body: text,
    status: 'read',
    sent_by: user.email,
  });
  // A reply to a message marks the conversation as replied.
  if (threadId) await admin.from('inbox_emails').update({ status: 'replied' }).eq('thread_id', threadId).eq('direction', 'in').neq('status', 'archived');
  if (error) return NextResponse.json({ ok: true, warning: `Sent, but not saved in the Inbox: ${error.message}` });
  return NextResponse.json({ ok: true, threadId: threadId ?? id });
}

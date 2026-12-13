import type { SupabaseClient } from '@supabase/supabase-js';
import { INBOX_ADDRESS, sendEmail } from '@/lib/email/send';

/**
 * Send an email from info@ (Jua email design) and keep it in the Inbox, in the same conversation as
 * anything else with this person, so their reply threads under it.
 */
export async function sendFromInbox(admin: SupabaseClient, o: { to: string; subject: string; text: string; by: string }) {
  const to = o.to.toLowerCase();
  const { data: last } = await admin
    .from('inbox_emails')
    .select('id, thread_id, message_id, references_header')
    .or(`to_address.eq.${to},from_address.eq.${to}`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const sent = await sendEmail({ to, subject: o.subject, text: o.text, inReplyTo: last?.message_id ?? null, references: last?.references_header ?? null });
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
    subject: o.subject,
    body: o.text,
    status: 'read',
    sent_by: o.by,
  });
}

import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { INBOX_ADDRESS, sendEmail } from '@/lib/email/send';
import { putFile } from '@/lib/files';
import { createAdminClient } from '@/lib/supabase/admin';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const MAX_FILES = 5;
const MAX_FILE = 5 * 1024 * 1024;
const MAX_TOTAL = 7 * 1024 * 1024; // Email providers refuse messages much larger than this (files grow by a third when sent).
const KINDS = /^(application\/pdf|image\/(png|jpeg|webp)|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation)|application\/msword|text\/plain)$/;

/**
 * Email one programme applicant from their page (Admin → Programme applications → an applicant), from
 * info@ in the Jua layout, with optional files (an admission letter, a form). Saved in the Inbox in the
 * same conversation as anything else with them; the files are kept with it. Sending does not change
 * their status: the Decision box does that.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('admissions');
  if (denied) return denied;
  const form = await request.formData().catch(() => null);
  if (!form) return bad('Nothing was sent.');
  const subject = String(form.get('subject') ?? '').trim().slice(0, 200);
  const text = String(form.get('text') ?? '').trim().slice(0, 20000);
  if (!subject || text.length < 10) return bad('Write a subject and a message.');
  if (/\[(write what you need|the reason|date)\]/i.test(`${subject}\n${text}`)) return bad('Fill in the part in [square brackets] first.');
  const files = form.getAll('files').filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f && (f as File).size > 0);
  if (files.length > MAX_FILES) return bad(`Attach at most ${MAX_FILES} files.`);
  for (const f of files) {
    if (f.size > MAX_FILE) return bad(`${f.name} is too big (the limit is 5 MB a file).`);
    if (!KINDS.test(f.type)) return bad(`${f.name}: attach a PDF, a picture, or a Word, Excel or PowerPoint file.`);
  }
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL) return bad('The files together are too big (the limit is 7 MB). Send a link to a large file instead.');

  const admin = createAdminClient();
  const { data: app } = await admin.from('programme_applications').select('id, email, name').eq('id', String(form.get('id') ?? '')).maybeSingle();
  if (!app) return bad('Application not found.', 404);
  const to = String(app.email).toLowerCase();

  // One conversation per person in the Inbox: answer under the latest email with them.
  const { data: last } = await admin
    .from('inbox_emails')
    .select('id, thread_id, message_id, references_header')
    .or(`to_address.eq.${to},from_address.eq.${to}`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const attachments = await Promise.all(files.map(async (f) => ({ name: f.name, type: f.type, data: new Uint8Array(await f.arrayBuffer()) })));
  let sent;
  try {
    sent = await sendEmail({ to, subject, text, inReplyTo: last?.message_id ?? null, references: last?.references_header ?? null, attachments });
  } catch (e) {
    return bad(`Not sent: ${(e as Error).message}`, 502);
  }
  const id = crypto.randomUUID();
  // Keep the files with the email, where the Inbox opens them (inbox-attachments/<email id>/<n>-<name>).
  const kept = await Promise.all(
    attachments.map(async (f, i) => {
      const path = `${id}/${i}-${f.name.replace(/[^\w.\- ]+/g, '_').slice(0, 120)}`;
      const ok = await putFile('inbox-attachments', path, f.data.buffer.slice(f.data.byteOffset, f.data.byteOffset + f.data.byteLength) as ArrayBuffer, f.type).then(() => true).catch(() => false);
      return { name: f.name, type: f.type, size: f.data.byteLength, path: ok ? path : null };
    }),
  );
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
    attachments: kept,
    status: 'read',
    sent_by: user.email,
  });
  return NextResponse.json({ ok: true, message: `Sent to ${to}${kept.length ? ` with ${kept.length} file${kept.length > 1 ? 's' : ''}` : ''}. It is in the Inbox too.` });
}

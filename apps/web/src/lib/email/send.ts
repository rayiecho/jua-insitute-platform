import { AwsClient } from 'aws4fetch';

/**
 * Outgoing email through Amazon SES (API v2, raw MIME so replies thread properly).
 * Cloudflare secrets: AWS_SES_ACCESS_KEY_ID, AWS_SES_SECRET_ACCESS_KEY, optional AWS_SES_REGION
 * (default eu-north-1, Stockholm) and EMAIL_FROM (default "Jua Institute <info@juainstitute.tech>").
 * Replies come back to info@, which the Email Worker (apps/email-worker) saves to the admin Inbox.
 */

export const INBOX_ADDRESS = 'info@juainstitute.tech';
const region = () => process.env.AWS_SES_REGION || 'eu-north-1';
export const fromHeader = () => process.env.EMAIL_FROM || `Jua Institute <${INBOX_ADDRESS}>`;

export function emailConfigured() {
  if (process.env.EMAIL_DRY_RUN === '1') return true;
  return Boolean(process.env.AWS_SES_ACCESS_KEY_ID && process.env.AWS_SES_SECRET_ACCESS_KEY);
}

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const wrap76 = (s: string) => s.replace(/.{1,76}/g, '$&\r\n');
/** RFC 2047 for non-ASCII header text (names, subjects). */
const headerText = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const clean = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain text → the Jua email layout: cream page, gold band, readable paragraphs, links clickable. */
export function brandedHtml(text: string) {
  const paras = text
    .trim()
    .split(/\n{2,}/)
    .map((p) => {
      const quoted = p.split('\n').every((l) => l.startsWith('>'));
      const inner = escapeHtml(p)
        .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#C97A2B">$1</a>')
        .replace(/\n/g, '<br>');
      return quoted
        ? `<p style="margin:0 0 16px;padding-left:12px;border-left:3px solid #eadcc3;color:#7a7060;font-size:14px">${inner}</p>`
        : `<p style="margin:0 0 16px">${inner}</p>`;
    })
    .join('');
  return `<!doctype html><html><body style="margin:0;background:#fbf6ec;font-family:Georgia,'Times New Roman',serif;color:#17140F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf6ec;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #eadcc3;border-radius:16px;overflow:hidden">
<tr><td style="background:#17140F;padding:18px 28px"><span style="color:#E8A93C;font-size:20px;font-weight:bold;letter-spacing:.5px">Jua Institute</span></td></tr>
<tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6">${paras}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #eadcc3;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a7f6c">
Jua Institute · Learning that reaches every village<br>Reply to this email or write to <a href="mailto:${INBOX_ADDRESS}" style="color:#C97A2B">${INBOX_ADDRESS}</a> · <a href="https://juainstitute.tech" style="color:#C97A2B">juainstitute.tech</a>
</td></tr></table></td></tr></table></body></html>`;
}

export type OutgoingEmail = {
  to: string;
  subject: string;
  text: string;
  inReplyTo?: string | null;
  references?: string | null;
  /** Files to attach (staff emails to applicants: letters, forms). Without any, the email is built exactly as before. */
  attachments?: { name: string; type: string; data: Uint8Array }[];
};

/** Bytes to base64 (attachments can be several MB, so in chunks). */
function bytesB64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const attachName = (n: string) => n.replace(/["\\\r\n]/g, '').slice(0, 150) || 'file';

/**
 * With attachments: the usual email (text + HTML) goes inside a multipart/mixed message, followed by each file.
 * `raw` is the finished email without files; its first line after the headers is its Content-Type.
 */
function withAttachments(raw: string, files: NonNullable<OutgoingEmail['attachments']>) {
  const mixed = `jua-mixed-${crypto.randomUUID()}`;
  const at = raw.indexOf('\r\nContent-Type: multipart/alternative;');
  const head = raw.slice(0, at);
  const body = raw.slice(at + 2);
  return [
    head,
    `Content-Type: multipart/mixed; boundary="${mixed}"`,
    '',
    `--${mixed}`,
    body.replace(/\r\n$/, ''),
    ...files.flatMap((f) => [
      `--${mixed}`,
      `Content-Type: ${f.type || 'application/octet-stream'}; name="${attachName(f.name)}"`,
      `Content-Disposition: attachment; filename="${attachName(f.name)}"`,
      'Content-Transfer-Encoding: base64',
      '',
      wrap76(bytesB64(f.data)),
    ]),
    `--${mixed}--`,
    '',
  ].join('\r\n');
}

/** Sends one email. Returns the Message-ID SES gives it (what replies will point back to) and the one we set. */
export async function sendEmail(mail: OutgoingEmail): Promise<{ messageId: string; ownMessageId: string }> {
  // Rehearsal copies of the site (EMAIL_DRY_RUN=1) never send: the email is kept in the test outbox table.
  if (process.env.EMAIL_DRY_RUN === '1') return dryRun(mail);
  if (!emailConfigured()) throw new Error('Email sending is not set up yet (AWS SES keys are missing).');
  const to = clean(mail.to);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to)) throw new Error(`Not a valid email address: ${to}`);

  const ownMessageId = `<${crypto.randomUUID()}@juainstitute.tech>`;
  const boundary = `jua-${crypto.randomUUID()}`;
  const text = mail.text.replace(/\r?\n/g, '\r\n');
  const headers = [
    `From: ${fromHeader()}`,
    `To: ${to}`,
    `Reply-To: ${INBOX_ADDRESS}`,
    `Subject: ${headerText(clean(mail.subject))}`,
    `Message-ID: ${ownMessageId}`,
    `Date: ${new Date().toUTCString()}`,
    ...(mail.inReplyTo ? [`In-Reply-To: ${clean(mail.inReplyTo)}`] : []),
    ...(mail.references || mail.inReplyTo ? [`References: ${clean([mail.references, mail.inReplyTo].filter(Boolean).join(' '))}`] : []),
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const raw = [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(b64(text)),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(b64(brandedHtml(mail.text))),
    `--${boundary}--`,
    '',
  ].join('\r\n');

  const aws = new AwsClient({
    accessKeyId: process.env.AWS_SES_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SES_SECRET_ACCESS_KEY!,
    service: 'ses',
    region: region(),
  });
  const res = await aws.fetch(`https://email.${region()}.amazonaws.com/v2/email/outbound-emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ Content: { Raw: { Data: b64(mail.attachments?.length ? withAttachments(raw, mail.attachments) : raw) } } }),
    // A stuck connection must not hang the page that sends the email.
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as { MessageId?: string; message?: string; Message?: string };
  if (!res.ok || !data.MessageId) throw new Error(`Amazon SES refused the email: ${data.message ?? data.Message ?? res.status}`);
  // SES replaces our Message-ID with its own; replies point at this one.
  return { messageId: `<${data.MessageId}@${region()}.amazonses.com>`, ownMessageId };
}

/** EMAIL_DRY_RUN=1: keep the email in the table test_outbox instead of sending it (rehearsals only). */
async function dryRun(mail: OutgoingEmail) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as unknown as { DB?: { prepare(s: string): { bind(...v: unknown[]): { run(): Promise<unknown> } } } }).DB;
  const id = `<${crypto.randomUUID()}@rehearsal.juainstitute.tech>`;
  await db?.prepare('CREATE TABLE IF NOT EXISTS test_outbox (id TEXT, to_address TEXT, subject TEXT, text TEXT, created_at TEXT)').bind().run();
  await db?.prepare('INSERT INTO test_outbox VALUES (?, ?, ?, ?, ?)').bind(id, mail.to, mail.subject, mail.attachments?.length ? `${mail.text}
[attached: ${mail.attachments.map((f) => `${f.name} (${f.data.length} bytes)`).join(', ')}]` : mail.text, new Date().toISOString()).run();
  return { messageId: id, ownMessageId: id };
}

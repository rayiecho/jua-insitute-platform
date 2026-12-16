import PostalMime from 'postal-mime';
// @ts-expect-error: provided by the Workers runtime
import { EmailMessage } from 'cloudflare:email';

type D1Stmt = { bind(...v: unknown[]): D1Stmt; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> };
interface Env {
  FORWARD_TO: string;
  /** "cloudflare" after the move: D1 (DB) and R2 (PRIVATE_FILES). Otherwise Supabase. */
  STORE?: string;
  DB?: { prepare(sql: string): D1Stmt };
  PRIVATE_FILES?: { put(key: string, body: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown> };
  /** Sends alerts (Cloudflare Email Routing; only to verified addresses such as FORWARD_TO). */
  ALERTS?: { send(m: unknown): Promise<void> };
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}
const onCloudflare = (env: Env) => env.STORE === 'cloudflare' && Boolean(env.DB && env.PRIVATE_FILES);
type ThreadRow = { thread_id: string | null; subject: string | null };

interface InboundEmail {
  from: string;
  to: string;
  raw: ReadableStream<Uint8Array>;
  rawSize: number;
  headers: Headers;
  forward(to: string, headers?: Headers): Promise<void>;
  setReject(reason: string): void;
}

const MAX_BODY = 200_000;

/** Plain text from an HTML-only email, so the admin page never renders sender HTML. */
function htmlToText(html: string) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Private files bucket for email attachments (Supabase storage, or R2 key inbox-attachments/<path>); staff open them from the admin Inbox. */
const BUCKET = 'inbox-attachments';
const MAX_ATTACHMENT = 20_000_000;

/** Keep one attachment; returns where it is stored, or null if it could not be kept. */
async function keepAttachment(env: Env, emailId: string, i: number, a: { filename?: string | null; mimeType?: string; content: ArrayBuffer | string }) {
  const body = typeof a.content === 'string' ? new TextEncoder().encode(a.content) : a.content;
  if (!body.byteLength || body.byteLength > MAX_ATTACHMENT) return null;
  const name = (a.filename || `attachment-${i + 1}`).replace(/[^\w.\- ]+/g, '_').slice(-120);
  const path = `${emailId}/${i + 1}-${name}`;
  if (onCloudflare(env)) {
    await env.PRIVATE_FILES!.put(`${BUCKET}/${path}`, body, { httpMetadata: { contentType: a.mimeType || 'application/octet-stream' } });
    return path;
  }
  const res = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': a.mimeType || 'application/octet-stream', 'x-upsert': 'true' },
    body,
  }).catch(() => null);
  if (!res?.ok) console.error('attachment not kept', name, res?.status, res ? await res.text().catch(() => '') : 'no response');
  return res?.ok ? path : null;
}

const baseSubject = (s: string) => s.replace(/^\s*((re|fw|fwd|aw|sv)\s*:\s*)+/i, '').trim().toLowerCase();

/** Which conversation an incoming email belongs to: by its reply headers, else by subject + sender. */
async function findThread(env: Env, ids: string[], from: string, subject: string): Promise<string | null> {
  if (onCloudflare(env)) {
    if (ids.length) {
      const list = JSON.stringify(ids.map((i) => i.replace(/"/g, '')));
      const { results } = await env.DB!.prepare(
        'SELECT thread_id, subject FROM inbox_emails WHERE message_id IN (SELECT value FROM json_each(?1)) OR alt_message_id IN (SELECT value FROM json_each(?1)) LIMIT 1',
      ).bind(list).all<ThreadRow>();
      if (results[0]?.thread_id) return results[0].thread_id;
    }
    const want = baseSubject(subject);
    if (!want) return null;
    const since = new Date(Date.now() - 90 * 86400_000).toISOString();
    const { results } = await env.DB!.prepare(
      "SELECT thread_id, subject FROM inbox_emails WHERE direction = 'out' AND to_address = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 20",
    ).bind(from, since).all<ThreadRow>();
    return results.find((r) => r.thread_id && baseSubject(r.subject ?? '') === want)?.thread_id ?? null;
  }
  const db = (q: string) =>
    fetch(`${env.SUPABASE_URL}/rest/v1/inbox_emails?${q}`, {
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    }).then((r) => (r.ok ? (r.json() as Promise<{ thread_id: string | null; subject: string | null }[]>) : []));
  if (ids.length) {
    const list = ids.map((i) => `"${i.replace(/"/g, '')}"`).join(',');
    const rows = await db(`select=thread_id,subject&or=${encodeURIComponent(`(message_id.in.(${list}),alt_message_id.in.(${list}))`)}&limit=1`);
    if (rows[0]?.thread_id) return rows[0].thread_id;
  }
  const want = baseSubject(subject);
  if (!want) return null;
  const since = new Date(Date.now() - 90 * 86400_000).toISOString();
  const rows = await db(`select=thread_id,subject&direction=eq.out&to_address=eq.${encodeURIComponent(from)}&created_at=gte.${since}&order=created_at.desc&limit=20`);
  return rows.find((r) => r.thread_id && baseSubject(r.subject ?? '') === want)?.thread_id ?? null;
}

/** A plain-text alert email to the staff Gmail, from alerts@juainstitute.tech. */
async function sendAlert(env: Env, subject: string, text: string) {
  if (!env.ALERTS) throw new Error('ALERTS binding missing');
  const crlf = String.fromCharCode(13, 10);
  const clean = (v: string) => v.split(String.fromCharCode(13)).join(" ").split(String.fromCharCode(10)).join(" ").slice(0, 200);
  const b64 = (v: string) => btoa(String.fromCharCode(...new TextEncoder().encode(v)));
  const body = b64(text).match(/.{1,76}/g)?.join(crlf) ?? "";
  const raw = [
    "From: Jua alerts <alerts@juainstitute.tech>",
    `To: ${env.FORWARD_TO}`,
    `Subject: =?UTF-8?B?${b64(clean(subject))}?=`,
    `Message-ID: <${crypto.randomUUID()}@juainstitute.tech>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join(crlf);
  await env.ALERTS.send(new EmailMessage('alerts@juainstitute.tech', env.FORWARD_TO, raw));
}

export default {
  /** Only reachable from Jua's own workers (service binding; this worker has no public address). */
  async fetch(request: Request, env: Env) {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/alert') return new Response('Not found', { status: 404 });
    const b = (await request.json().catch(() => ({}))) as { subject?: string; text?: string };
    if (!b.subject || !b.text) return new Response('subject and text needed', { status: 400 });
    try {
      await sendAlert(env, b.subject, b.text.slice(0, 20_000));
      return new Response('sent');
    } catch (e) {
      console.error('alert not sent', e);
      return new Response(String(e), { status: 500 });
    }
  },

  async email(message: InboundEmail, env: Env) {
    // Read the raw message once: forwarding and parsing both need it.
    const raw = await new Response(message.raw).arrayBuffer();

    // 1. Gmail first, so staff always get the email even if saving fails.
    let forwarded = true;
    try {
      await message.forward(env.FORWARD_TO);
    } catch (e) {
      forwarded = false;
      console.error('forward failed', e);
    }

    // 2. A copy for the admin Inbox.
    try {
      const mail = await PostalMime.parse(raw);
      const text = (mail.text?.trim() || (mail.html ? htmlToText(mail.html) : '')).slice(0, MAX_BODY);
      const from = (mail.from?.address || message.from).toLowerCase();
      const refIds = [mail.inReplyTo, mail.references].filter(Boolean).join(' ').match(/<[^<>\s]+>/g) ?? [];
      const id = crypto.randomUUID();
      const threadId = (await findThread(env, refIds, from, mail.subject ?? '').catch(() => null)) ?? id;
      const row = {
        id,
        thread_id: threadId,
        direction: 'in',
        in_reply_to: mail.inReplyTo ?? null,
        references_header: mail.references ?? null,
        message_id: mail.messageId ?? null,
        from_address: from,
        from_name: mail.from?.name || null,
        to_address: message.to.toLowerCase(),
        reply_to: mail.replyTo?.[0]?.address ?? null,
        subject: (mail.subject ?? '').slice(0, 500) || null,
        body: text || null,
        // The files themselves go to storage, so staff can open them in the app, not only in Gmail.
        attachments: await Promise.all(
          (mail.attachments ?? []).map(async (a, i) => ({
            name: a.filename ?? 'attachment',
            type: a.mimeType,
            size: typeof a.content === 'string' ? a.content.length : a.content.byteLength,
            path: await keepAttachment(env, id, i, a).catch(() => null),
          })),
        ),
        forwarded,
        size: message.rawSize,
      };
      const save = (r: object) =>
        fetch(`${env.SUPABASE_URL}/rest/v1/inbox_emails?on_conflict=message_id`, {
          method: 'POST',
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=ignore-duplicates,return=minimal',
          },
          body: JSON.stringify(r),
        });
      if (onCloudflare(env)) {
        const d1Row: Record<string, unknown> = { ...row, attachments: JSON.stringify(row.attachments), forwarded: row.forwarded ? 1 : 0, created_at: new Date().toISOString() };
        const cols = Object.keys(d1Row);
        await env.DB!.prepare(`INSERT INTO inbox_emails (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) ON CONFLICT (message_id) DO NOTHING`)
          .bind(...cols.map((c) => d1Row[c] ?? null))
          .run();
        return;
      }
      let res = await save(row);
      if (res.status === 400) {
        // Before migration 0021 the threading columns do not exist yet: save without them.
        const { thread_id: _t, direction: _d, in_reply_to: _i, references_header: _r, ...basic } = row;
        res = await save(basic);
      }
      if (!res.ok) console.error('save failed', res.status, await res.text());
    } catch (e) {
      console.error('parse/save failed', e);
    }
  },
};

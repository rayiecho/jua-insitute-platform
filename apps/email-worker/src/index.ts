import PostalMime from 'postal-mime';

interface Env {
  FORWARD_TO: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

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

export default {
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
      const row = {
        message_id: mail.messageId ?? null,
        from_address: (mail.from?.address || message.from).toLowerCase(),
        from_name: mail.from?.name || null,
        to_address: message.to.toLowerCase(),
        reply_to: mail.replyTo?.[0]?.address ?? null,
        subject: (mail.subject ?? '').slice(0, 500) || null,
        body: text || null,
        attachments: (mail.attachments ?? []).map((a) => ({ name: a.filename ?? 'attachment', type: a.mimeType, size: typeof a.content === 'string' ? a.content.length : a.content.byteLength })),
        forwarded,
        size: message.rawSize,
      };
      const res = await fetch(`${env.SUPABASE_URL}/rest/v1/inbox_emails?on_conflict=message_id`, {
        method: 'POST',
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates,return=minimal',
        },
        body: JSON.stringify(row),
      });
      if (!res.ok) console.error('save failed', res.status, await res.text());
    } catch (e) {
      console.error('parse/save failed', e);
    }
  },
};

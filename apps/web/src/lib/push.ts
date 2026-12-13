import type { SupabaseClient } from '@supabase/supabase-js';
import { VAPID_PUBLIC_KEY } from '@/lib/pushPublic';

/**
 * Browser pop-up notifications (Web Push), sent straight from the site with no outside service:
 * the message is encrypted for each device (RFC 8291, "aes128gcm") and the request is signed with
 * Jua's VAPID key (RFC 8292). The private key is the Cloudflare secret VAPID_PRIVATE_JWK.
 */
export type PushMessage = { title: string; body: string; url: string; tag?: string };

const enc = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;
const b64u = {
  encode: (b: ArrayBuffer | Uint8Array) => {
    const bytes = b instanceof Uint8Array ? b : new Uint8Array(b);
    let s = '';
    for (const x of bytes) s += String.fromCharCode(x);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  decode: (s: string): Bytes => {
    const t = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  },
};
const concat = (...parts: Uint8Array[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** RFC 8291: the encrypted body for one device. `salt` and `ephemeral` can be given for testing. */
export async function encryptPayload(p256dh: string, authSecret: string, plaintext: Bytes, opts: { salt?: Bytes; ephemeral?: CryptoKeyPair } = {}) {
  const uaPublic = b64u.decode(p256dh);
  const auth = b64u.decode(authSecret);
  const eph = opts.ephemeral ?? ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = opts.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // One record: the message, then the 0x02 delimiter that marks the last record.
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(plaintext, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

/** RFC 8292: the signed token that proves the push comes from Jua. */
async function vapidAuth(endpoint: string) {
  const jwk = JSON.parse(process.env.VAPID_PRIVATE_JWK ?? 'null') as JsonWebKey | null;
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { ...jwk, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u.encode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u.encode(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:info@juainstitute.tech' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u.encode(sig)}, k=${VAPID_PUBLIC_KEY}`;
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string; failures: number };

/** Send one message to every device of these learners. Never throws: a failed push never breaks the action. */
export async function pushToUsers(admin: SupabaseClient, userIds: string[], msg: PushMessage) {
  if (!userIds.length || !process.env.VAPID_PRIVATE_JWK) return { sent: 0 };
  const subs: Sub[] = [];
  for (let i = 0; i < userIds.length; i += 150) {
    const { data, error } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth, failures').in('user_id', userIds.slice(i, i + 150));
    if (error) return { sent: 0 };
    subs.push(...((data ?? []) as Sub[]));
  }
  const payload = enc.encode(JSON.stringify({ title: msg.title.slice(0, 120), body: msg.body.slice(0, 240), url: msg.url, tag: msg.tag ?? msg.url }));
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        const authHeader = await vapidAuth(s.endpoint);
        if (!authHeader) return;
        const res = await fetch(s.endpoint, {
          method: 'POST',
          headers: { TTL: '86400', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Urgency: 'normal', Authorization: authHeader },
          body: await encryptPayload(s.p256dh, s.auth, payload),
          signal: AbortSignal.timeout(10_000),
        });
        if (res.status === 404 || res.status === 410) await admin.from('push_subscriptions').delete().eq('id', s.id); // the device is gone
        else if (res.ok) {
          sent++;
          await admin.from('push_subscriptions').update({ last_ok_at: new Date().toISOString(), failures: 0 }).eq('id', s.id);
        } else await admin.from('push_subscriptions').update({ failures: s.failures + 1 }).eq('id', s.id);
      } catch {
        /* a slow or broken push service never stops the rest */
      }
    }),
  );
  return { sent };
}

/** Run a push after the response is sent (Cloudflare waitUntil), so pages never wait for it. */
export async function pushInBackground(work: Promise<unknown>) {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const { ctx } = await getCloudflareContext({ async: true });
    ctx.waitUntil(work.catch(() => undefined));
  } catch {
    await work.catch(() => undefined);
  }
}

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { MEDIA_ORIGIN } from '@/lib/media';

/**
 * Jua's files in Cloudflare R2, with the same calls the app used with Supabase storage, so each
 * caller changes only `admin.storage.from(...)` → `files.from(...)`.
 *
 *   lesson-videos      → R2 jua-learning-media (binding MEDIA), key lesson-videos/<path>, public at media.juainstitute.tech
 *   scholarship-voice  → R2 jua-private-files (binding PRIVATE_FILES), key scholarship-voice/<path>
 *   inbox-attachments  → R2 jua-private-files, key inbox-attachments/<path>
 *
 * Private files have no public address. A signed link (/api/files?t=…) lets one person read or upload
 * one file for a short time; the token is an HMAC with APP_SECRET, so nothing is stored for it.
 */
export type FileBucket = 'lesson-videos' | 'scholarship-voice' | 'inbox-attachments';
const PUBLIC: FileBucket[] = ['lesson-videos'];

type R2Object = { body: ReadableStream; size: number; httpMetadata?: { contentType?: string; cacheControl?: string } };
type R2 = {
  put(key: string, body: ArrayBuffer | ReadableStream | Uint8Array, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string; contentDisposition?: string } }): Promise<unknown>;
  get(key: string): Promise<R2Object | null>;
  head(key: string): Promise<{ size: number } | null>;
  delete(keys: string | string[]): Promise<void>;
};
type Env = { MEDIA?: R2; PRIVATE_FILES?: R2; APP_SECRET?: string };

async function env(): Promise<Env> {
  const { env: e } = await getCloudflareContext({ async: true });
  return e as unknown as Env;
}
export const isPublic = (bucket: FileBucket) => PUBLIC.includes(bucket);
export const r2Key = (bucket: FileBucket, path: string) => `${bucket}/${path.replace(/^\/+/, '')}`;
async function r2For(bucket: FileBucket): Promise<R2> {
  const e = await env();
  const b = isPublic(bucket) ? e.MEDIA : e.PRIVATE_FILES;
  if (!b) throw new Error('File storage is not connected here.');
  return b;
}

// ---- signed tokens -------------------------------------------------------------------------------
type Grant = { b: FileBucket; p: string; op: 'get' | 'put'; exp: number; max?: number; dl?: string };
const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmacKey() {
  const secret = (await env()).APP_SECRET;
  if (!secret || secret.length < 32) throw new Error('APP_SECRET is not set.');
  // A key for file links only, derived from the app secret.
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const derived = new Uint8Array(await crypto.subtle.sign('HMAC', base, enc.encode('jua-files-v1')));
  return crypto.subtle.importKey('raw', derived, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signGrant(g: Grant): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(g)));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}
export async function readGrant(token: string): Promise<Grant | null> {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const g = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Grant;
    return g.exp > Date.now() / 1000 ? g : null;
  } catch {
    return null;
  }
}

// ---- the Supabase-shaped API ---------------------------------------------------------------------
type Result<T> = { data: T; error: null } | { data: null; error: { message: string } };
const fail = (e: unknown) => ({ data: null, error: { message: e instanceof Error ? e.message : String(e) } }) as const;
/** Uploads are capped: voice notes, pictures and documents, never videos (those use the media library). */
const MAX_UPLOAD = 25 * 1024 * 1024;

export const files = {
  from(bucket: FileBucket) {
    return {
      /** A link the browser can PUT one file to, for two hours (Supabase's default). */
      async createSignedUploadUrl(path: string): Promise<Result<{ signedUrl: string; path: string; token: string }>> {
        try {
          const token = await signGrant({ b: bucket, p: path, op: 'put', exp: Math.floor(Date.now() / 1000) + 7200, max: MAX_UPLOAD });
          return { data: { signedUrl: `/api/files?t=${token}`, path, token }, error: null };
        } catch (e) {
          return fail(e);
        }
      },
      /** A link to read one file for `seconds`; `download` makes the browser save it under that name. */
      async createSignedUrl(path: string, seconds: number, opts?: { download?: string | boolean }): Promise<Result<{ signedUrl: string }>> {
        try {
          const dl = opts?.download ? (typeof opts.download === 'string' ? opts.download : path.split('/').pop()) : undefined;
          const token = await signGrant({ b: bucket, p: path, op: 'get', exp: Math.floor(Date.now() / 1000) + Math.max(30, seconds), dl });
          return { data: { signedUrl: `/api/files?t=${token}` }, error: null };
        } catch (e) {
          return fail(e);
        }
      },
      async upload(path: string, body: ArrayBuffer | Uint8Array | Blob, opts?: { contentType?: string; cacheControl?: string; upsert?: boolean }): Promise<Result<{ path: string }>> {
        try {
          const r2 = await r2For(bucket);
          const key = r2Key(bucket, path);
          if (opts?.upsert === false && (await r2.head(key))) return { data: null, error: { message: 'The resource already exists' } };
          const bytes = body instanceof Blob ? await body.arrayBuffer() : body;
          const cache = opts?.cacheControl ? (/^\d+$/.test(opts.cacheControl) ? `max-age=${opts.cacheControl}` : opts.cacheControl) : undefined;
          await r2.put(key, bytes, { httpMetadata: { contentType: opts?.contentType, cacheControl: cache ?? (isPublic(bucket) ? 'public, max-age=31536000' : 'private, max-age=0') } });
          return { data: { path }, error: null };
        } catch (e) {
          return fail(e);
        }
      },
      async download(path: string): Promise<Result<Blob>> {
        try {
          const obj = await (await r2For(bucket)).get(r2Key(bucket, path));
          if (!obj) return { data: null, error: { message: 'Object not found' } };
          return { data: new Blob([await new Response(obj.body).arrayBuffer()], { type: obj.httpMetadata?.contentType ?? '' }), error: null };
        } catch (e) {
          return fail(e);
        }
      },
      async remove(paths: string[]): Promise<Result<{ name: string }[]>> {
        try {
          if (paths.length) await (await r2For(bucket)).delete(paths.map((p) => r2Key(bucket, p)));
          return { data: paths.map((name) => ({ name })), error: null };
        } catch (e) {
          return fail(e);
        }
      },
      /** Public files only: the address on media.juainstitute.tech. */
      getPublicUrl(path: string) {
        return { data: { publicUrl: `${MEDIA_ORIGIN}/${r2Key(bucket, path)}` } };
      },
    };
  },
};

/** For the /api/files route. */
export async function openFile(bucket: FileBucket, path: string) {
  return (await r2For(bucket)).get(r2Key(bucket, path));
}
export async function putFile(bucket: FileBucket, path: string, body: ReadableStream | ArrayBuffer, contentType: string) {
  await (await r2For(bucket)).put(r2Key(bucket, path), body, { httpMetadata: { contentType, cacheControl: isPublic(bucket) ? 'public, max-age=31536000' : 'private, max-age=0' } });
}

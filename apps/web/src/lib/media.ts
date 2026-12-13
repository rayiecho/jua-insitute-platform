import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Learning media in Cloudflare R2 (bucket jua-learning-media, binding MEDIA), served publicly from
 * https://media.juainstitute.tech. Uploads come through the app in parts (multipart), so a large
 * video works on a slow connection, and no R2 keys are needed anywhere.
 */
export const MEDIA_ORIGIN = 'https://media.juainstitute.tech';
export const PART_BYTES = 8 * 1024 * 1024;

type Part = { partNumber: number; etag: string };
type Upload = { uploadPart(n: number, body: ArrayBuffer): Promise<Part>; complete(parts: Part[]): Promise<unknown>; abort(): Promise<void> };
export type Bucket = {
  put(key: string, body: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string; contentDisposition?: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream } | null>;
  delete(key: string): Promise<void>;
  createMultipartUpload(key: string, opts?: { httpMetadata?: { contentType?: string } }): Promise<{ uploadId: string; key: string }>;
  resumeMultipartUpload(key: string, uploadId: string): Upload;
};

export async function mediaBucket(): Promise<Bucket | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return ((env as unknown as { MEDIA?: Bucket }).MEDIA ?? null) as Bucket | null;
  } catch {
    return null;
  }
}

export type MediaKind = 'video' | 'pdf' | 'image' | 'audio' | 'document' | 'other';
export function kindOf(mime: string, name: string): MediaKind {
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (/\.(docx?|pptx?|xlsx?|odt|txt|csv)$/i.test(name)) return 'document';
  return 'other';
}

/** A safe, unique file name in the bucket: lessons/2026/12/<random>-<name>. */
export function newKey(name: string) {
  const clean = name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'file';
  const d = new Date();
  return `lessons/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID().slice(0, 8)}-${clean}`;
}

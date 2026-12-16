import { files, openFile, type FileBucket } from '@/lib/files';
import { internalAllowed } from '@/lib/db/internal';

/**
 * Files for Jua's own back-end programs (the video builder, the email worker's fallback, scripts).
 *   PUT    ?bucket=lesson-videos&path=ads/<id>/wide.mp4   body = the file   → { publicUrl? }
 *   GET    ?bucket=…&path=…                                                → the file
 *   DELETE ?bucket=…&path=…
 */
const BUCKETS: FileBucket[] = ['lesson-videos', 'scholarship-voice', 'inbox-attachments'];
function target(request: Request) {
  const u = new URL(request.url);
  const bucket = u.searchParams.get('bucket') as FileBucket;
  const path = (u.searchParams.get('path') ?? '').replace(/^\/+/, '');
  if (!BUCKETS.includes(bucket) || !path || path.includes('..')) return null;
  return { bucket, path };
}

export async function PUT(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const t = target(request);
  if (!t) return new Response('Bad file', { status: 400 });
  const r = await files.from(t.bucket).upload(t.path, await request.arrayBuffer(), {
    contentType: request.headers.get('content-type') ?? undefined,
    cacheControl: request.headers.get('cache-control') ?? undefined,
  });
  if (r.error) return Response.json({ error: r.error.message }, { status: 500 });
  return Response.json({ ok: true, publicUrl: t.bucket === 'lesson-videos' ? files.from(t.bucket).getPublicUrl(t.path).data.publicUrl : null });
}

export async function GET(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const t = target(request);
  if (!t) return new Response('Bad file', { status: 400 });
  const obj = await openFile(t.bucket, t.path);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType ?? 'application/octet-stream' } });
}

export async function DELETE(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const t = target(request);
  if (!t) return new Response('Bad file', { status: 400 });
  const r = await files.from(t.bucket).remove([t.path]);
  return r.error ? Response.json({ error: r.error.message }, { status: 500 }) : Response.json({ ok: true });
}

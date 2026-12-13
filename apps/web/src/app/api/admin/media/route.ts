import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { notifyMany, programmeLearners } from '@/lib/portal/core';
import { moveToBin } from '@/lib/recycle';
import { createAdminClient } from '@/lib/supabase/admin';
import { MEDIA_ORIGIN, kindOf, mediaBucket, newKey } from '@/lib/media';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * The media library (Admin → Content studio → Media). Uploads: start → parts (./part) → complete.
 * Files go to R2 and are served from media.juainstitute.tech.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('content');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const bucket = await mediaBucket();

  switch (b.action) {
    case 'start': {
      if (!bucket) return bad('File storage is not connected here.', 503);
      const name = text(b.name, 200) || 'file';
      const mime = text(b.mime, 120) || 'application/octet-stream';
      const key = newKey(name);
      const up = await bucket.createMultipartUpload(key, { httpMetadata: { contentType: mime } });
      return NextResponse.json({ ok: true, key, uploadId: up.uploadId });
    }
    case 'complete': {
      if (!bucket) return bad('File storage is not connected here.', 503);
      const key = text(b.key, 300);
      const uploadId = text(b.uploadId, 300);
      const parts = (Array.isArray(b.parts) ? b.parts : []) as { partNumber: number; etag: string }[];
      if (!key || !uploadId || !parts.length) return bad('The upload is incomplete.');
      await bucket.resumeMultipartUpload(key, uploadId).complete(parts.sort((x, y) => x.partNumber - y.partNumber));
      const name = text(b.name, 200);
      const mime = text(b.mime, 120);
      const row = {
        key,
        url: `${MEDIA_ORIGIN}/${key}`,
        title: text(b.title, 200) || name.replace(/\.[a-z0-9]+$/i, ''),
        kind: kindOf(mime, name),
        mime: mime || null,
        size_bytes: Number(b.size) || null,
        course_id: text(b.course_id, 40) || null,
        in_library: b.in_library !== false,
        tags: (Array.isArray(b.tags) ? b.tags : []).map((t) => text(t, 40)).filter(Boolean).slice(0, 10),
        uploaded_by: user?.email ?? null,
      };
      const { data, error } = await admin.from('media_assets').insert(row).select('*').single();
      if (error) return bad(error.message, 500);
      // From the Media library with "Tell learners" on: the programme's learners (or everyone's, for any programme) hear about it.
      if (b.announce === true && row.in_library) {
        const ids = await programmeLearners(admin, row.course_id);
        if (ids.length) await notifyMany(admin, ids, `New resource: ${row.title}`, 'It is in Resources, ready to watch, read or download.', '/dashboard/resources');
      }
      return NextResponse.json({ ok: true, asset: data });
    }
    case 'abort': {
      if (bucket && b.key && b.uploadId) await bucket.resumeMultipartUpload(text(b.key, 300), text(b.uploadId, 300)).abort().catch(() => undefined);
      return NextResponse.json({ ok: true });
    }
    case 'update': {
      const id = text(b.id, 40);
      const patch: Record<string, unknown> = {};
      if (typeof b.title === 'string') patch.title = text(b.title, 200);
      if ('course_id' in b) patch.course_id = text(b.course_id, 40) || null;
      if (typeof b.in_library === 'boolean') patch.in_library = b.in_library;
      if (Array.isArray(b.tags)) patch.tags = b.tags.map((t) => text(t, 40)).filter(Boolean).slice(0, 10);
      const { error } = await admin.from('media_assets').update(patch).eq('id', id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' });
    }
    case 'delete': {
      // The file stays in storage while it is in the recycle bin; it is removed only when the super admin deletes it for good.
      const { data: a } = await admin.from('media_assets').select('key, title').eq('id', text(b.id, 40)).maybeSingle();
      if (!a) return bad('Not found.', 404);
      const r = await moveToBin(admin, { area: 'Content', label: `Media file: ${a.title}`, by: user.email ?? '', parts: [{ table: 'media_assets', match: { id: text(b.id, 40) } }], r2Keys: [a.key] });
      return r.ok ? NextResponse.json({ ok: true, message: 'Moved to the recycle bin.' }) : bad(r.error, 500);
    }
  }
  return bad('Unknown action.');
}

export async function GET(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const q = new URL(request.url).searchParams;
  let query = createAdminClient().from('media_assets').select('*').order('created_at', { ascending: false }).limit(500);
  if (q.get('kind')) query = query.eq('kind', q.get('kind')!);
  const { data, error } = await query;
  return error ? bad(error.message, 500) : NextResponse.json({ ok: true, assets: data ?? [] });
}

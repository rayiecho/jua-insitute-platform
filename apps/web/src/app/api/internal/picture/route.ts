import { NextResponse } from 'next/server';
import { designPictureFree } from '@/lib/adImages';
import { internalAllowed } from '@/lib/db/internal';
import { files } from '@/lib/files';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Jua's own tools only: design one picture with the free designer (Workers AI, inside the free daily
 * allowance) and keep it as a draft for staff to choose from: lesson-videos/drafts/<path>.
 * POST { prompt, path, width?, height? } → { url }
 */
export async function POST(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { prompt?: string; path?: string; width?: number; height?: number; ad?: string };
  // For an ad (Ad studio): designed exactly as its "Design this picture" button does, saved with the ad.
  if (typeof b.ad === 'string' && /^[0-9a-f-]{36}$/.test(b.ad) && b.prompt) {
    try {
      const admin = createAdminClient();
      const pic = await designPictureFree(admin, b.prompt, true);
      const key = `ads/${b.ad}/design-${crypto.randomUUID()}.${pic.mime === 'image/png' ? 'png' : 'jpg'}`;
      const up = await files.from('lesson-videos').upload(key, pic.bytes, { contentType: pic.mime, cacheControl: '31536000' });
      if (up.error) throw new Error(up.error.message);
      return NextResponse.json({ ok: true, path: key, url: files.from('lesson-videos').getPublicUrl(key).data.publicUrl });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
    }
  }
  const path = String(b.path ?? '').replace(/^\/+/, '');
  if (!b.prompt || !/^[a-z0-9][a-z0-9/_.-]{0,150}\.(png|jpg|jpeg)$/i.test(path) || path.includes('..')) return NextResponse.json({ error: 'prompt and a path like avatars/baraka-1.png are needed' }, { status: 400 });
  const size = (v: unknown, d: number) => Math.min(1536, Math.max(512, Math.round((Number(v) || d) / 16) * 16));
  const admin = createAdminClient();
  try {
    const pic = await designPictureFree(admin, b.prompt, false, { width: size(b.width, 1024), height: size(b.height, 1024), style: null });
    const key = `drafts/${path.replace(/\.(png|jpe?g)$/i, pic.mime === 'image/png' ? '.png' : '.jpg')}`;
    const up = await files.from('lesson-videos').upload(key, pic.bytes, { contentType: pic.mime, cacheControl: 'public, max-age=3600' });
    if (up.error) throw new Error(up.error.message);
    return NextResponse.json({ ok: true, url: files.from('lesson-videos').getPublicUrl(key).data.publicUrl, model: pic.model });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}

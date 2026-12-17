import { NextResponse } from 'next/server';
import { internalAllowed } from '@/lib/db/internal';
import { files } from '@/lib/files';
import { makeClip, videoSpend, MONTHLY_CAP_USD } from '@/lib/adVideo';
import { createAdminClient } from '@/lib/supabase/admin';
import type { VideoModelId } from '@/lib/adVideoModels';

/**
 * Jua's own tools only (tests and comparisons): one moving clip, kept as a draft at
 * lesson-videos/drafts/video/<path>. POST { prompt, path, seconds, model?, image?, last_frame?, vertical?, hd?, draft?, seed? }
 */
export async function POST(request: Request) {
  if (!(await internalAllowed(request))) return new Response('Forbidden', { status: 403 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const path = String(b.path ?? '');
  if (!b.prompt || !/^[a-z0-9][a-z0-9/_-]{0,120}\.mp4$/i.test(path) || path.includes('..')) return NextResponse.json({ error: 'prompt and a path like test/scene-1.mp4 are needed' }, { status: 400 });
  const admin = createAdminClient();
  try {
    const clip = await makeClip(admin, {
      prompt: String(b.prompt).slice(0, 2000),
      image: typeof b.image === 'string' ? b.image : undefined,
      lastFrame: typeof b.last_frame === 'string' ? b.last_frame : undefined,
      seconds: Number(b.seconds) || 5,
      model: typeof b.model === 'string' ? (b.model as VideoModelId) : undefined,
      vertical: b.vertical !== false,
      hd: b.hd === true,
      draft: b.draft === true,
      seed: typeof b.seed === 'number' ? b.seed : undefined,
    });
    const key = `drafts/video/${path}`;
    const up = await files.from('lesson-videos').upload(key, clip.bytes, { contentType: 'video/mp4', cacheControl: 'public, max-age=3600' });
    if (up.error) throw new Error(up.error.message);
    const spent = await videoSpend(admin);
    return NextResponse.json({ ok: true, url: files.from('lesson-videos').getPublicUrl(key).data.publicUrl, cost: clip.cost, seconds: clip.seconds, model: clip.model, month: { ...spent, cap: MONTHLY_CAP_USD } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}

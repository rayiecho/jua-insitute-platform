import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { AD_MOTIONS, AD_VOICES } from '@/lib/ads';
import { IMAGE_PRICE_USD, designPicture, designPictureFree, freeUsage, imageUsage } from '@/lib/adImages';

/**
 * The Ad studio (/admin/ads): create and edit ads (scenes of a picture, the words the voice says,
 * a headline and a camera move), upload pictures to lesson-videos/ads/<id>/, and start the
 * renderer (.github/workflows/ad-videos.yml, apps/video/scripts/ad/make-ad.mjs).
 */
const REPO = 'rayiecho/jua-insitute-platform';
const WORKFLOW = 'ad-videos.yml';
const BUCKET = 'lesson-videos';
const VOICE_IDS = AD_VOICES.map((v) => v.id);
const MOTIONS = AD_MOTIONS.map(([m]) => m);
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isId = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);

export async function POST(request: Request) {
  const { denied, user } = await requireAdmin('content');
  if (denied) return denied;
  const admin = createAdminClient();
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const missing = (e: { message: string } | null) => (e && /relation .*ads|ads.* does not exist|schema cache/i.test(e.message) ? bad('Run migration 0043 (the Ad studio) in Supabase first.', 500) : null);

  switch (b.action) {
    case 'create': {
      const { data, error } = await admin.from('ads').insert({ title: text(b.title, 120) || 'New ad', created_by: user?.email ?? null }).select('id').single();
      return missing(error) ?? (error ? bad(error.message, 500) : NextResponse.json({ ok: true, id: data.id }));
    }
    case 'save': {
      if (!isId(b.id)) return bad('Ad not found.');
      const raw = Array.isArray(b.scenes) ? (b.scenes as Record<string, unknown>[]).slice(0, 12) : [];
      const scenes = raw.map((s) => ({
        image: typeof s.image === 'string' && s.image.startsWith(`ads/${b.id}/`) ? s.image : '',
        narration: text(s.narration, 300),
        headline: text(s.headline, 60),
        idea: text(s.idea, 300),
        motion: MOTIONS.includes(String(s.motion)) ? String(s.motion) : 'auto',
      }));
      const { error } = await admin
        .from('ads')
        .update({ title: text(b.title, 120) || 'New ad', scenes, voice: VOICE_IDS.includes(String(b.voice)) ? String(b.voice) : 'aura-2-thalia-en', music: b.music === 'none' ? 'none' : 'warm', end_line: text(b.end_line, 60) || 'Apply for Cohort 1', updated_at: new Date().toISOString() })
        .eq('id', b.id);
      return missing(error) ?? (error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' }));
    }
    case 'upload_url': {
      // A picture for a scene: the browser resizes it to a JPEG first, then uploads it straight to storage.
      if (!isId(b.id)) return bad('Ad not found.');
      const path = `ads/${b.id}/img-${crypto.randomUUID()}.jpg`;
      const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
      return error || !data ? bad('Uploads are not available just now.', 503) : NextResponse.json({ ok: true, url: data.signedUrl, path });
    }
    case 'design': {
      // A picture designed by Google's image model from the scene idea, in the Jua style;
      // earlier scenes' pictures go along as references so the same people appear again.
      if (!isId(b.id)) return bad('Ad not found.');
      const idea = text(b.idea, 400);
      if (idea.length < 8) return bad('Describe the picture first (who, where, doing what).');
      const refs: Uint8Array[] = [];
      for (const r of (Array.isArray(b.refs) ? b.refs : []).slice(0, 5)) {
        if (typeof r !== 'string' || !r.startsWith(`ads/${b.id}/`)) continue;
        const { data } = await admin.storage.from(BUCKET).download(r);
        if (data) refs.push(new Uint8Array(await data.arrayBuffer()));
      }
      try {
        // Free (Cloudflare FLUX) unless Google is chosen and connected.
        const google = b.engine === 'google' && Boolean(process.env.GEMINI_API_KEY);
        const pic = google ? await designPicture(admin, idea, b.vertical !== false, refs) : await designPictureFree(admin, idea, b.vertical !== false);
        const path = `ads/${b.id}/design-${crypto.randomUUID()}.${pic.mime === 'image/png' ? 'png' : 'jpg'}`;
        const { error } = await admin.storage.from(BUCKET).upload(path, pic.bytes, { contentType: pic.mime, cacheControl: '31536000' });
        if (error) return bad(`The picture was made but not saved: ${error.message}`, 500);
        if (google) {
          const usage = await imageUsage(admin);
          return NextResponse.json({ ok: true, path, message: `Designed by Google (about $${IMAGE_PRICE_USD.toFixed(2)}). ${usage.used} of ${usage.limit} paid pictures this month.` });
        }
        const free = await freeUsage(admin);
        return NextResponse.json({ ok: true, path, free, message: `Designed free. About ${free.left} more free pictures today.` });
      } catch (e) {
        return bad((e as Error).message, 502);
      }
    }
    case 'usage': {
      return NextResponse.json({ ok: true, connected: Boolean(process.env.GEMINI_API_KEY), ...(await imageUsage(admin)), price: IMAGE_PRICE_USD, free: await freeUsage(admin) });
    }
    case 'render': {
      if (!isId(b.id)) return bad('Ad not found.');
      const { data: ad, error } = await admin.from('ads').select('scenes, status').eq('id', b.id).maybeSingle();
      if (missing(error)) return missing(error)!;
      if (!ad) return bad('Ad not found.', 404);
      const scenes = (ad.scenes ?? []) as { image: string; narration: string }[];
      if (!scenes.length) return bad('Add at least one scene.');
      if (scenes.some((s) => !s.image)) return bad('Every scene needs a picture.');
      if (['queued', 'rendering'].includes(ad.status)) return bad('This ad is already being made.');
      const token = process.env.GITHUB_ACTIONS_TOKEN;
      if (!token) return bad('The video builder is not connected (GITHUB_ACTIONS_TOKEN is not set).', 503);
      await admin.from('ads').update({ status: 'queued', error: null, updated_at: new Date().toISOString() }).eq('id', b.id);
      const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'jua-institute-admin' },
        body: JSON.stringify({ ref: 'master', inputs: { ad: b.id } }),
      });
      if (!res.ok) {
        await admin.from('ads').update({ status: 'failed', error: `GitHub did not start the builder (${res.status}).` }).eq('id', b.id);
        return bad(`GitHub did not start the builder (${res.status}).`, 502);
      }
      return NextResponse.json({ ok: true, message: 'Making the video: about 3 to 6 minutes. This page updates when it is ready.' });
    }
    case 'status': {
      if (!isId(b.id)) return bad('Ad not found.');
      const { data } = await admin.from('ads').select('status, output, error').eq('id', b.id).maybeSingle();
      return NextResponse.json({ ok: true, ...(data ?? {}) });
    }
    case 'delete': {
      if (!isId(b.id)) return bad('Ad not found.');
      const { error } = await admin.from('ads').delete().eq('id', b.id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Deleted.' });
    }
  }
  return bad('Unknown action.');
}

import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { marketerCode } from '@/lib/access/money';
import { MEDIA_ORIGIN, mediaBucket } from '@/lib/media';
import { createAdminClient } from '@/lib/supabase/admin';
import { kitItem, saveTeamKit, teamKit, type KitItem } from '@/lib/team';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const ok = (message?: string) => NextResponse.json({ ok: true, message });
const KIT_PREFIX = 'lesson-videos/team-kit/';

/** A new key for a kit file: public (media.juainstitute.tech/lesson-videos/team-kit/…), so /team can show it. */
function kitKey(name: string) {
  const clean = name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'file';
  const d = new Date();
  return `${KIT_PREFIX}${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID().slice(0, 8)}-${clean}`;
}

/**
 * Admin → Marketing team: leads and their links, and the team kit (posters and videos on /team).
 * Uploads: kit_start → parts (./part) → kit_complete, which adds the item.
 */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin(['communications', 'admissions']);
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();

  switch (b.action) {
    // ---------------------------------------------------------------- leads
    case 'lead_add': {
      const name = text(b.name, 120);
      if (name.split(/\s+/).length < 2) return bad('Type the lead’s full name.');
      const { data, error } = await admin.from('marketers').insert({ name, phone: text(b.phone, 40) || null, email: text(b.email, 160).toLowerCase() || null }).select('id').single();
      if (error || !data) return bad('Could not add them. Please try again.', 500);
      const code = await marketerCode(admin, data.id, name.split(/\s+/)[0]);
      if (!code) return bad('Added, but their code could not be made. Please try again.', 500);
      return ok(`Added. Their code is ${code}.`);
    }
    case 'lead_active': {
      const id = text(b.id, 40);
      if (!id) return bad('Lead not found.');
      await admin.from('marketers').update({ active: b.active === true }).eq('id', id);
      return ok(b.active === true ? 'Their link works again.' : 'Paused: their page says so, and applications with their code are still counted.');
    }

    // ---------------------------------------------------------------- kit uploads
    case 'kit_start': {
      const bucket = await mediaBucket();
      if (!bucket) return bad('File storage is not connected here.', 503);
      const mime = text(b.mime, 120);
      if (!/^(image\/(png|jpeg|webp)|video\/(mp4|quicktime|webm))$/.test(mime)) return bad('Choose a picture (PNG, JPG or WebP) or a video (MP4, MOV or WebM).');
      const key = kitKey(text(b.name, 200));
      const up = await bucket.createMultipartUpload(key, { httpMetadata: { contentType: mime } });
      return NextResponse.json({ ok: true, key, uploadId: up.uploadId });
    }
    case 'kit_abort': {
      const bucket = await mediaBucket();
      const key = text(b.key, 300);
      if (bucket && key.startsWith(KIT_PREFIX) && b.uploadId) await bucket.resumeMultipartUpload(key, text(b.uploadId, 300)).abort().catch(() => undefined);
      return ok();
    }
    case 'kit_complete': {
      const bucket = await mediaBucket();
      if (!bucket) return bad('File storage is not connected here.', 503);
      const key = text(b.key, 300);
      const uploadId = text(b.uploadId, 300);
      const parts = (Array.isArray(b.parts) ? b.parts : []) as { partNumber: number; etag: string }[];
      if (!key.startsWith(KIT_PREFIX) || !uploadId || !parts.length) return bad('The upload is incomplete.');
      await bucket.resumeMultipartUpload(key, uploadId).complete(parts.sort((x, y) => x.partNumber - y.partNumber));
      const url = `${MEDIA_ORIGIN}/${key}`;
      const video = text(b.mime, 120).startsWith('video/');
      const item = kitItem({
        id: crypto.randomUUID().slice(0, 12),
        title: text(b.title, 120) || text(b.name, 120).replace(/\.[a-z0-9]+$/i, ''),
        caption: text(b.caption, 1500),
        preview: video ? null : url,
        files: [{ label: video ? 'Video' : 'Poster', url, kind: video ? 'video' : 'image' }],
        added_at: new Date().toISOString(),
      })!;
      await saveTeamKit(admin, [item, ...(await teamKit(admin))]);
      console.log('team kit: added', item.title, 'by', user?.email);
      return ok('Added to the team page.');
    }

    // ---------------------------------------------------------------- kit items
    case 'kit_add_ad': {
      const id = text(b.ad_id, 40);
      const { data: ad } = await admin.from('ads').select('id, title, status, output').eq('id', id).maybeSingle();
      const out = (ad?.output ?? {}) as { poster?: string; vertical?: string; wide?: string };
      if (!ad || ad.status !== 'ready' || !out.vertical) return bad('That ad is not finished yet.');
      const kit = await teamKit(admin);
      if (kit.some((k) => k.ad_id === ad.id)) return bad('That ad is already on the team page.');
      const files = [
        { label: 'Tall video (WhatsApp status, TikTok, Reels)', url: out.vertical, kind: 'video' },
        ...(out.wide ? [{ label: 'Wide video (YouTube, Facebook)', url: out.wide, kind: 'video' }] : []),
        ...(out.poster ? [{ label: 'Picture', url: out.poster, kind: 'image' }] : []),
      ];
      const item = kitItem({ id: crypto.randomUUID().slice(0, 12), title: ad.title, caption: text(b.caption, 1500), preview: out.poster ?? null, files, ad_id: ad.id, added_at: new Date().toISOString() });
      if (!item) return bad('That ad’s files are not on media.juainstitute.tech.');
      await saveTeamKit(admin, [item, ...kit]);
      return ok('Added to the team page.');
    }
    case 'kit_edit': {
      const kit = await teamKit(admin);
      const i = kit.findIndex((k) => k.id === text(b.id, 40));
      if (i < 0) return bad('Not found.');
      const next: KitItem = { ...kit[i], title: text(b.title, 120) || kit[i].title, caption: text(b.caption, 1500) };
      kit[i] = next;
      await saveTeamKit(admin, kit);
      return ok('Saved.');
    }
    case 'kit_remove': {
      const kit = await teamKit(admin);
      const id = text(b.id, 40);
      if (!kit.some((k) => k.id === id)) return bad('Not found.');
      await saveTeamKit(admin, kit.filter((k) => k.id !== id));
      return ok('Removed from the team page. The file itself is kept.');
    }
  }
  return bad('Unknown action.');
}

import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { SupabaseClient } from '@supabase/supabase-js';
import { VIDEO_MONTHLY_CAP_USD, clipCost, clipSeconds, videoModel, type VideoModelId } from '@/lib/adVideoModels';

/**
 * Bringing an ad's pictures to life (Ad studio): one picture → a short moving clip, made by a video
 * model on Cloudflare (lib/adVideoModels.ts) and paid from Cloudflare credit ("Unified Billing").
 * Spend is counted per calendar month and stops at VIDEO_MONTHLY_CAP_USD, so a mistake can never
 * run up a bill. The clip has no sound: the Ad studio adds the voice, captions and music.
 */
export const MONTHLY_CAP_USD = VIDEO_MONTHLY_CAP_USD;
const KEY = 'ad_video_spend';
const month = () => new Date().toISOString().slice(0, 7);

export async function videoSpend(admin: SupabaseClient) {
  const { data } = await admin.from('app_integrations').select('value').eq('key', KEY).maybeSingle();
  const v = (data?.value ?? {}) as { month?: string; usd?: number; clips?: number };
  return v.month === month() ? { usd: Number(v.usd) || 0, clips: Number(v.clips) || 0 } : { usd: 0, clips: 0 };
}

export type ClipAsk = {
  prompt: string;
  /** The picture to start from: an https address (or a data: URI for P-Video). Without one, the clip is made from the words only. */
  image?: string;
  /** A picture to end on, so the clip flows into the next scene (models that can). */
  lastFrame?: string;
  seconds: number;
  model?: VideoModelId;
  vertical?: boolean;
  hd?: boolean;
  draft?: boolean;
  seed?: number;
};
type AiBinding = { run(model: string, input: Record<string, unknown>): Promise<unknown> };

/** Clear words for Cloudflare's billing answers. */
function plain(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/insufficient unified billing credits|add additional credits/i.test(m)) return 'There is no Cloudflare credit for moving pictures yet. Add some in the Cloudflare dashboard: AI → AI Gateway → Credits, then try again.';
  return m;
}

/** Makes one clip; returns the video's bytes and what it cost. Refuses when the month's cap would be passed. */
export async function makeClip(admin: SupabaseClient, a: ClipAsk) {
  const model = videoModel(a.model);
  const seconds = clipSeconds(model, a.seconds);
  const draft = Boolean(a.draft && model.draft);
  const cost = clipCost(model, seconds, Boolean(a.hd), draft);
  const spent = await videoSpend(admin);
  if (spent.usd + cost > MONTHLY_CAP_USD) throw new Error(`This would pass this month's moving-picture budget of $${MONTHLY_CAP_USD} ($${spent.usd.toFixed(2)} used). It starts again next month.`);
  const { env } = await getCloudflareContext({ async: true });
  const ai = (env as unknown as { AI?: AiBinding }).AI;
  if (!ai) throw new Error('Workers AI is not connected here.');

  const vertical = a.vertical !== false;
  const end = model.endPicture ? a.lastFrame : undefined;
  let input: Record<string, unknown>;
  if (model.id === 'lightricks/ltx-2-5-fast') {
    input = { prompt: a.prompt, duration: seconds, fps: 24, generate_audio: false, resolution: a.hd ? (vertical ? '1080x1920' : '1920x1080') : vertical ? '720x1280' : '1280x720' };
    if (a.image) input.image_uri = a.image;
    if (end) input.last_frame_uri = end;
  } else if (model.id === 'alibaba/wan-2.7-i2v') {
    if (!a.image) throw new Error('Wan 2.7 needs a picture to start from.');
    input = { image: a.image, prompt: a.prompt, duration: seconds, resolution: a.hd ? '1080P' : '720P', watermark: false, negative_prompt: 'text, letters, logos, watermark, distorted hands, extra fingers, blurry faces' };
    if (a.seed != null) input.seed = a.seed;
  } else {
    input = { prompt: a.prompt, duration: seconds, resolution: a.hd ? '1080p' : '720p', draft, save_audio: false, prompt_upsampling: true };
    if (a.image) input.image = a.image;
    else input.aspect_ratio = vertical ? '9:16' : '16:9';
    if (end) input.last_frame_image = end;
    if (a.seed != null) input.seed = a.seed;
  }

  let out: unknown;
  try {
    out = await ai.run(model.id, input);
  } catch (e) {
    throw new Error(plain(e));
  }
  let bytes: ArrayBuffer;
  if (out instanceof ReadableStream) bytes = await new Response(out).arrayBuffer();
  else {
    const o = out as { result?: { video?: string }; video?: string; errors?: { message?: string }[] };
    const url = o?.result?.video ?? o?.video;
    if (!url) throw new Error(plain(o?.errors?.[0]?.message ?? `No video came back: ${JSON.stringify(out).slice(0, 200)}`));
    const v = await fetch(url);
    if (!v.ok) throw new Error(`The video was made but could not be fetched (${v.status}).`);
    bytes = await v.arrayBuffer();
  }
  await admin.from('app_integrations').upsert({ key: KEY, value: { month: month(), usd: Math.round((spent.usd + cost) * 1000) / 1000, clips: spent.clips + 1 }, updated_at: new Date().toISOString() });
  return { bytes, cost, seconds, model: model.id, draft };
}

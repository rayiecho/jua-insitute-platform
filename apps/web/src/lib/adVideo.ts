import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Moving pictures for ads: Pruna P-Video through Cloudflare (Unified Billing, paid from Cloudflare credit).
 * Prices (developers.cloudflare.com/ai/models/pruna/p-video, Dec 2026), per second of video:
 * 720p $0.02, 720p draft $0.005, 1080p $0.04, 1080p draft $0.01.
 * Spend is counted per month and stops at MONTHLY_CAP_USD, so a mistake can never run up a bill.
 */
export const VIDEO_MODEL = 'pruna/p-video';
export const MONTHLY_CAP_USD = 10;
const PRICE: Record<string, number> = { '720p': 0.02, '720p-draft': 0.005, '1080p': 0.04, '1080p-draft': 0.01 };
const KEY = 'ad_video_spend';
const month = () => new Date().toISOString().slice(0, 7);

export async function videoSpend(admin: SupabaseClient) {
  const { data } = await admin.from('app_integrations').select('value').eq('key', KEY).maybeSingle();
  const v = (data?.value ?? {}) as { month?: string; usd?: number; clips?: number };
  return v.month === month() ? { usd: Number(v.usd) || 0, clips: Number(v.clips) || 0 } : { usd: 0, clips: 0 };
}

export type ClipAsk = { prompt: string; image?: string; lastFrame?: string; seconds: number; aspect?: string; resolution?: '720p' | '1080p'; draft?: boolean; seed?: number };
type AiBinding = { run(model: string, input: Record<string, unknown>): Promise<unknown> };

/** Makes one clip; returns the video's bytes. Refuses when the month's cap would be passed. */
export async function makeClip(admin: SupabaseClient, a: ClipAsk) {
  const seconds = Math.min(20, Math.max(1, Math.round(a.seconds)));
  const res = a.resolution ?? '720p';
  const cost = seconds * PRICE[`${res}${a.draft ? '-draft' : ''}`];
  const spent = await videoSpend(admin);
  if (spent.usd + cost > MONTHLY_CAP_USD) throw new Error(`This month's moving-picture budget ($${MONTHLY_CAP_USD}) would be passed: $${spent.usd.toFixed(2)} used. It resets next month.`);
  const { env } = await getCloudflareContext({ async: true });
  const ai = (env as unknown as { AI?: AiBinding }).AI;
  if (!ai) throw new Error('Workers AI is not connected here.');
  const input: Record<string, unknown> = { prompt: a.prompt, duration: seconds, resolution: res, draft: Boolean(a.draft), save_audio: false, prompt_upsampling: true };
  if (a.image) input.image = a.image;
  else input.aspect_ratio = a.aspect ?? '9:16';
  if (a.lastFrame) input.last_frame_image = a.lastFrame;
  if (a.seed != null) input.seed = a.seed;
  const out = (await ai.run(VIDEO_MODEL, input)) as { result?: { video?: string }; video?: string } | ReadableStream;
  let bytes: ArrayBuffer;
  if (out instanceof ReadableStream) bytes = await new Response(out).arrayBuffer();
  else {
    const url = out?.result?.video ?? out?.video;
    if (!url) throw new Error(`No video in the answer: ${JSON.stringify(out).slice(0, 300)}`);
    const v = await fetch(url);
    if (!v.ok) throw new Error(`The video could not be fetched (${v.status}).`);
    bytes = await v.arrayBuffer();
  }
  await admin.from('app_integrations').upsert({ key: KEY, value: { month: month(), usd: Math.round((spent.usd + cost) * 1000) / 1000, clips: spent.clips + 1 }, updated_at: new Date().toISOString() });
  return { bytes, cost, seconds };
}

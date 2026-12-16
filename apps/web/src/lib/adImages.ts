import type { SupabaseClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { AD_STYLE } from '@/lib/ads';

/**
 * Pictures for the Ad studio, designed by Google's Nano Banana Pro (gemini-3-pro-image) through
 * the Gemini API's Interactions endpoint (https://aistudio.google.com/docs/image-generation):
 * the scene idea plus the Jua style, and earlier scenes as references so the same people appear.
 * Listed price: $0.134 per 1K/2K picture (checked 16 December 2026). Every picture carries
 * Google's SynthID watermark. A monthly limit keeps the spend capped.
 */
export const IMAGE_MODEL = 'gemini-3-pro-image';
export const IMAGE_PRICE_USD = 0.134;
export const DEFAULT_MONTHLY_LIMIT = 150;

const month = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 7);

export async function imageUsage(admin: SupabaseClient) {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'ad_images').maybeSingle();
  const v = (data?.value ?? {}) as { month?: string; count?: number; limit?: number };
  const limit = Number(v.limit) > 0 ? Number(v.limit) : DEFAULT_MONTHLY_LIMIT;
  return { used: v.month === month() ? Number(v.count) || 0 : 0, limit };
}
async function countOne(admin: SupabaseClient) {
  const u = await imageUsage(admin);
  await admin.from('app_integrations').upsert({ key: 'ad_images', value: { month: month(), count: u.used + 1, limit: u.limit }, updated_at: new Date().toISOString() });
}

/** Design one picture. `refs` are earlier pictures (JPEG bytes) whose people should appear again. */
export async function designPicture(admin: SupabaseClient, idea: string, vertical: boolean, refs: Uint8Array[] = []): Promise<{ bytes: Uint8Array; mime: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Picture design is not connected yet: add the GEMINI_API_KEY secret.');
  const u = await imageUsage(admin);
  if (u.used >= u.limit) throw new Error(`This month's limit of ${u.limit} designed pictures is reached. Upload pictures instead, or raise the limit.`);
  const prompt = [
    idea.trim() || 'A young learner at the Jua hub',
    refs.length ? 'Keep the same people (faces, hair, skin tone, clothes) as in the reference pictures, in a new moment.' : '',
    AD_STYLE,
    vertical ? 'Tall portrait picture, the main subject in the middle third, space at the top and bottom for words.' : 'Wide picture, the main subject slightly off-centre.',
  ]
    .filter(Boolean)
    .join(' ');
  const input = [
    { type: 'text', text: prompt },
    ...refs.slice(0, 5).map((b) => ({ type: 'image', mime_type: 'image/jpeg', data: Buffer.from(b).toString('base64') })),
  ];
  let ratio = vertical ? '9:16' : '16:9';
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({ model: IMAGE_MODEL, input, response_format: { type: 'image', aspect_ratio: ratio, mime_type: 'image/jpeg', image_size: '2K' } }),
    });
    const text = await res.text();
    if (res.ok) {
      const j = JSON.parse(text) as { steps?: { type: string; content?: { type: string; data?: string; mime_type?: string }[] }[] };
      const img = (j.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).find((c) => c.type === 'image' && c.data);
      if (!img?.data) throw new Error('No picture came back. Try describing it differently.');
      await countOne(admin);
      return { bytes: new Uint8Array(Buffer.from(img.data, 'base64')), mime: img.mime_type ?? 'image/jpeg' };
    }
    // An unsupported shape: fall back to the nearest common one.
    if (res.status === 400 && /aspect/i.test(text) && ratio !== (vertical ? '3:4' : '4:3')) {
      ratio = vertical ? '3:4' : '4:3';
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
      continue;
    }
    throw new Error(`Google did not make the picture (${res.status}): ${text.slice(0, 200)}`);
  }
  throw new Error('Google is busy. Try again in a minute.');
}

// ---------------------------------------------------------------- free: Cloudflare Workers AI
/**
 * Free pictures from Cloudflare Workers AI (FLUX), inside the free allowance of 10,000 neurons a
 * day (resets 00:00 UTC; https://developers.cloudflare.com/workers-ai/platform/pricing/). Each
 * picture's cost is estimated high and design stops at FREE_DAILY_NEURONS, so it never costs money.
 * FLUX.2 klein 4B (tall pictures) first; FLUX.1 schnell (square) if klein refuses the request.
 */
const FREE_DAILY_NEURONS = 8000;
const NEURONS: Record<string, number> = { '@cf/black-forest-labs/flux-2-klein-4b': 320, '@cf/black-forest-labs/flux-1-schnell': 100 };
const utcDay = () => new Date().toISOString().slice(0, 10);

export async function freeUsage(admin: SupabaseClient) {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'ad_images_free').maybeSingle();
  const v = (data?.value ?? {}) as { day?: string; neurons?: number; count?: number };
  const today = v.day === utcDay();
  const neurons = today ? Number(v.neurons) || 0 : 0;
  return { neurons, count: today ? Number(v.count) || 0 : 0, left: Math.max(0, Math.floor((FREE_DAILY_NEURONS - neurons) / NEURONS['@cf/black-forest-labs/flux-2-klein-4b'])) };
}

type AiBinding = { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
/** Picture size and style: the Ad studio uses tall or wide with the ad style; other uses (tutor avatars, lesson pictures) give their own. */
export type PictureShape = { width: number; height: number; style: string | null };
export async function designPictureFree(admin: SupabaseClient, idea: string, vertical: boolean, shape?: PictureShape): Promise<{ bytes: Uint8Array; mime: string; model: string }> {
  const { env } = await getCloudflareContext({ async: true });
  const ai = (env as unknown as { AI?: AiBinding }).AI;
  if (!ai) throw new Error('Free picture design is not connected (the Workers AI binding is missing).');
  const u = await freeUsage(admin);
  if (u.neurons + NEURONS['@cf/black-forest-labs/flux-2-klein-4b'] > FREE_DAILY_NEURONS) throw new Error("Today's free pictures are used up (they reset at 3 am Kenya time). Upload a picture instead, or design more tomorrow.");
  const prompt = (shape ? [idea.trim(), shape.style ?? ''] : [idea.trim(), AD_STYLE, vertical ? 'Tall portrait composition, the main subject in the middle third.' : 'Wide composition.']).join(' ').trim().slice(0, 2000);
  const seed = Math.floor(Math.random() * 1_000_000);
  // FLUX.2 models take their inputs as form data (a "multipart" object).
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('width', String(shape?.width ?? (vertical ? 768 : 1344)));
  form.append('height', String(shape?.height ?? (vertical ? 1344 : 768)));
  form.append('seed', String(seed));
  const packed = new Response(form);
  const attempts: [string, Record<string, unknown>][] = [
    ['@cf/black-forest-labs/flux-2-klein-4b', { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } }],
    ['@cf/black-forest-labs/flux-1-schnell', { prompt, steps: 8 }],
  ];
  const errors: string[] = [];
  for (const [model, input] of attempts) {
    try {
      const out = (await ai.run(model, input)) as { image?: string } | ReadableStream | null;
      let b64 = out && typeof out === 'object' && 'image' in out ? (out as { image?: string }).image : undefined;
      if (!b64 && out instanceof ReadableStream) b64 = Buffer.from(await new Response(out).arrayBuffer()).toString('base64');
      if (!b64) throw new Error('no picture in the answer');
      await admin.from('app_integrations').upsert({ key: 'ad_images_free', value: { day: utcDay(), neurons: u.neurons + NEURONS[model], count: u.count + 1 }, updated_at: new Date().toISOString() });
      const bytes = new Uint8Array(Buffer.from(b64, 'base64'));
      const mime = bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
      return { bytes, mime, model };
    } catch (e) {
      errors.push(`${model.split('/').pop()}: ${(e as Error).message}`);
    }
  }
  throw new Error(`The free picture designer did not answer (${errors.join(' | ').slice(0, 400)}). Try again, or upload a picture.`);
}

import type { SupabaseClient } from '@supabase/supabase-js';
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

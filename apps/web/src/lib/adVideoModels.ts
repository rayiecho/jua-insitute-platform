/**
 * The models that bring an ad's pictures to life (Cloudflare, paid from Cloudflare credit), with
 * Cloudflare's listed prices per second of video (developers.cloudflare.com/ai/models/…, Dec 2026).
 * Safe for the browser: no server imports here.
 */
export type VideoModelId = 'pruna/p-video' | 'lightricks/ltx-2-5-fast' | 'alibaba/wan-2.7-i2v';
export type VideoModel = {
  id: VideoModelId;
  label: string;
  note: string;
  /** US$ per second: [720p, 1080p]. */
  price: [number, number];
  /** US$ per second for a quick lower-quality draft, if the model has one: [720p, 1080p]. */
  draft?: [number, number];
  /** Can end on a chosen picture (so a scene flows into the next one). */
  endPicture: boolean;
  /** Lengths it can make, in seconds. */
  seconds: number[];
};

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const VIDEO_MODELS: VideoModel[] = [
  { id: 'pruna/p-video', label: 'P-Video (cheapest)', note: 'Pruna. Quick drafts for a few cents, then the sharp version.', price: [0.02, 0.04], draft: [0.005, 0.01], endPicture: true, seconds: range(1, 20) },
  { id: 'lightricks/ltx-2-5-fast', label: 'LTX-2.5 Fast', note: 'Lightricks. Smooth, cinematic motion.', price: [0.09, 0.15], endPicture: true, seconds: [2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20] },
  { id: 'alibaba/wan-2.7-i2v', label: 'Wan 2.7', note: 'Alibaba. Strong people and faces. Cannot end on the next picture.', price: [0.1, 0.15], endPicture: false, seconds: range(2, 15) },
];
export const DEFAULT_VIDEO_MODEL: VideoModelId = 'pruna/p-video';
/** The most the Ad studio spends on moving pictures in one calendar month (US$). */
export const VIDEO_MONTHLY_CAP_USD = 10;

export const videoModel = (id: unknown) => VIDEO_MODELS.find((m) => m.id === id) ?? VIDEO_MODELS[0];

/** The nearest length the model can make, at least as long as wanted (capped at 10 s for ads). */
export function clipSeconds(model: VideoModel, wanted: number) {
  const want = Math.min(10, Math.max(2, Math.ceil(wanted)));
  return model.seconds.find((s) => s >= want) ?? model.seconds[model.seconds.length - 1];
}

/** What a clip costs (US$). */
export function clipCost(model: VideoModel, seconds: number, sharp1080: boolean, draft: boolean) {
  const per = draft && model.draft ? model.draft[sharp1080 ? 1 : 0] : model.price[sharp1080 ? 1 : 0];
  return Math.round(per * seconds * 1000) / 1000;
}

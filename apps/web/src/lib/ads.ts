import { TUTORS } from '@/lib/tutors/catalog';

/** The Ad studio's voices: Jua's default narrator and the ten tutor voices (Deepgram Aura-2). */
export const AD_VOICES: { id: string; label: string; sample?: string }[] = [
  { id: 'aura-2-thalia-en', label: 'Thalia: warm and clear (default narrator)' },
  ...TUTORS.map((t) => ({ id: t.voice, label: `${t.name}'s voice: ${t.voiceNote.toLowerCase()}`, sample: t.sample })),
];
export const AD_MOTIONS: [string, string][] = [
  ['auto', 'Camera: automatic'],
  ['in', 'Slow zoom in'],
  ['out', 'Slow zoom out'],
  ['left', 'Glide left'],
  ['right', 'Glide right'],
  ['up', 'Rise up'],
];
/** The look every ad picture shares, so the ads feel like one brand. */
export const AD_STYLE =
  'Warm, high-quality illustration in a modern painterly style with soft light and rich detail; rural Kenya (a village learning hub, murram roads, sugarcane fields, iron-roofed homes, markets); golden-hour sunlight; Jua colours: gold (#E8A93C), amber (#C97A2B) and charcoal (#17140F) accents; young East African people with warm, hopeful expressions; cinematic composition with space for words; no text, no letters, no logos.';
export const adPrompt = (scene: string, vertical: boolean) => `${scene.trim() || 'A young learner at the Jua hub'}. ${AD_STYLE} ${vertical ? 'Tall 9:16 portrait image, subject centred.' : 'Wide 16:9 image.'}`;

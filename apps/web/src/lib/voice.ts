import type { createAdminClient } from '@/lib/supabase/admin';

type Db = ReturnType<typeof createAdminClient>;

/**
 * "Give Your Voice" (Mozilla Common Voice) and voice settings. See docs/voice-and-common-voice-plan.md.
 *
 * Common Voice facts, checked 2026-12-08 against Mozilla's own terms
 * (github.com/mozilla/legal-docs, prod/en/common_voice_terms.md) and its languages API:
 * - open to anyone over 19; anyone 19 or under needs a parent or guardian's consent and supervision;
 * - every contribution (recordings, validations, sentences) is released to the public under CC0;
 * - speaking and listening need no account; writing sentences needs a Mozilla account;
 * - sw (Kiswahili), luo (Dholuo) and rw (Kinyarwanda) are all open for contributions.
 * Jua only links to the official site: it never records, uploads or stores Common Voice audio,
 * and never sends learners' tutoring audio anywhere.
 */

export const CV_LANGS = [
  { code: 'sw', name: 'Kiswahili', native: 'Kiswahili', note: 'Spoken across Kenya, Tanzania and East Africa.' },
  { code: 'luo', name: 'Dholuo', native: 'Dholuo', note: 'Very few people have recorded Dholuo yet, so every sentence really counts.' },
  { code: 'rw', name: 'Kinyarwanda', native: 'Ikinyarwanda', note: 'The language of Rwanda.' },
] as const;
export type CvLang = (typeof CV_LANGS)[number]['code'];
export const isCvLang = (v: unknown): v is CvLang => CV_LANGS.some((l) => l.code === v);

export const cvUrl = (lang: CvLang, what: 'speak' | 'listen' | 'write') => `https://commonvoice.mozilla.org/${lang}/${what}`;

/** Kenya's date today, as YYYY-MM-DD. */
export const kenyaDay = (d = new Date()) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);

/** Learners who have reported at least one contribution wear the Sauti Yetu badge. */
export const BADGE = 'Sauti Yetu (Our Voice)';

export async function hasVoiceBadge(admin: Db, userId: string) {
  const { count, error } = await admin.from('voice_contributions').select('id', { count: 'exact', head: true }).eq('user_id', userId);
  return !error && (count ?? 0) > 0;
}

/**
 * Voice tutoring settings (app_integrations key 'voice'). Every saving can be switched off here, and
 * then the tutor behaves exactly as it did before. The live tutor (apps/agent) reads the same row.
 */
export type VoiceSettings = {
  /** Lesson microphone: seconds of speech per learner per Kenya day. 0 means no limit. */
  daily_stt_seconds: number;
  /** Live tutor: keep replies short (about 2–3 sentences) unless the learner asks for more. */
  short_replies: boolean;
  /** Live tutor: play the fixed welcome and closing lines from cached audio instead of synthesising them again. */
  cached_phrases: boolean;
  /** Live tutor's cloud STT: 'deepgram' (streaming, today) or 'groq' (Whisper; only speech is sent). */
  stt_cloud: 'deepgram' | 'deepgram3' | 'groq';
  /** Live tutor's STT language: 'en' (today) or 'sw' (needs nova-3 or Whisper; nova-2 has no Kiswahili). */
  stt_language: 'en' | 'sw';
  /** Live tutor: STT provider. 'cloud' = Deepgram (today), 'local' = hub Whisper server, 'hybrid' = local first, cloud if it fails. */
  stt_mode: 'cloud' | 'local' | 'hybrid';
  /** Live tutor: TTS provider, same meaning. */
  tts_mode: 'cloud' | 'local' | 'hybrid';
  /** Address of the hub's local speech server (Jua Local), e.g. http://192.168.1.20:8765 */
  local_url: string;
};

export const VOICE_DEFAULTS: VoiceSettings = {
  daily_stt_seconds: 0,
  short_replies: false,
  cached_phrases: false,
  stt_cloud: 'deepgram',
  stt_language: 'en',
  stt_mode: 'cloud',
  tts_mode: 'cloud',
  local_url: '',
};

const MODES = ['cloud', 'local', 'hybrid'] as const;

export function cleanVoiceSettings(v: Partial<Record<keyof VoiceSettings, unknown>> | null | undefined): VoiceSettings {
  const o = v ?? {};
  const mode = (x: unknown, d: VoiceSettings['stt_mode']) => (MODES.includes(x as never) ? (x as VoiceSettings['stt_mode']) : d);
  const n = Math.round(Number(o.daily_stt_seconds));
  return {
    daily_stt_seconds: Number.isFinite(n) ? Math.min(Math.max(n, 0), 6 * 3600) : VOICE_DEFAULTS.daily_stt_seconds,
    short_replies: typeof o.short_replies === 'boolean' ? o.short_replies : VOICE_DEFAULTS.short_replies,
    cached_phrases: typeof o.cached_phrases === 'boolean' ? o.cached_phrases : VOICE_DEFAULTS.cached_phrases,
    stt_cloud: o.stt_cloud === 'groq' || o.stt_cloud === 'deepgram3' ? o.stt_cloud : 'deepgram',
    stt_language: o.stt_language === 'sw' ? 'sw' : 'en',
    stt_mode: mode(o.stt_mode, VOICE_DEFAULTS.stt_mode),
    tts_mode: mode(o.tts_mode, VOICE_DEFAULTS.tts_mode),
    local_url: typeof o.local_url === 'string' && /^https?:\/\/[\w.:-]+\/?$/.test(o.local_url.trim()) ? o.local_url.trim().replace(/\/$/, '') : '',
  };
}

export async function voiceSettings(admin: Db): Promise<VoiceSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'voice').maybeSingle();
  return cleanVoiceSettings(data?.value as Partial<VoiceSettings> | null);
}

/**
 * The lesson microphone's daily limit. Returns whether this learner may send more speech today.
 * Fails open: if the table is missing or the check fails, the microphone keeps working.
 */
export async function voiceAllowance(admin: Db, userId: string, s: VoiceSettings) {
  if (!s.daily_stt_seconds) return { ok: true, used: 0, limit: 0 };
  const { data, error } = await admin.from('voice_usage_daily').select('stt_seconds').eq('user_id', userId).eq('day', kenyaDay()).maybeSingle();
  if (error) return { ok: true, used: 0, limit: s.daily_stt_seconds };
  const used = data?.stt_seconds ?? 0;
  return { ok: used < s.daily_stt_seconds, used, limit: s.daily_stt_seconds };
}

export async function addVoiceSeconds(admin: Db, userId: string, seconds: number) {
  if (!(seconds > 0)) return;
  await admin.rpc('add_voice_seconds', { p_user: userId, p_day: kenyaDay(), p_seconds: Math.ceil(seconds) }).then(
    () => undefined,
    () => undefined,
  );
}

export const VOICE_LIMIT_MESSAGE =
  "Great practice! You've used today's speaking time, and the microphone opens again tomorrow.";

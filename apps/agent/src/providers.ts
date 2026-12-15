import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stt as sttNs, tts as ttsNs, type VAD } from '@livekit/agents';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as openai from '@livekit/agents-plugin-openai';
import { AudioFrame } from '@livekit/rtc-node';
import { supabase } from './supabase.js';

/**
 * Voice settings and swappable speech providers (docs/voice-and-common-voice-plan.md).
 *
 * Settings come from app_integrations key 'voice' (Admin → Voice in the web app). Every default
 * below is exactly what the tutor did before these settings existed, so an empty or missing row,
 * or a failed lookup, changes nothing.
 *
 *   stt_mode / tts_mode   'cloud'  = the cloud provider (today: Deepgram)
 *                         'local'  = the hub's own speech server (Jua Local), see scripts/voice/local_server.py
 *                         'hybrid' = hub first, cloud when the hub server fails or is slow
 *   stt_cloud             'deepgram' (streaming, today) or 'groq' (Whisper; only speech is sent, gated by VAD)
 *   short_replies         tell the tutor to keep each reply to about 2-3 sentences unless asked for more
 *   cached_phrases        fixed lines (the 3-minute warning, the goodbye) are synthesised once and replayed
 */
export type VoiceSettings = {
  short_replies: boolean;
  cached_phrases: boolean;
  stt_mode: 'cloud' | 'local' | 'hybrid';
  tts_mode: 'cloud' | 'local' | 'hybrid';
  stt_cloud: 'deepgram' | 'deepgram3' | 'groq';
  /**
   * Language for the cloud STT: 'en' (today) or 'sw'. Deepgram's 'multi' mode was tested and does not
   * cover Kiswahili (91% word error), so it is not offered.
   */
  stt_language: 'en' | 'sw';
  local_url: string;
};

export const VOICE_DEFAULTS: VoiceSettings = {
  short_replies: false,
  cached_phrases: false,
  stt_mode: 'cloud',
  tts_mode: 'cloud',
  stt_cloud: 'deepgram',
  stt_language: 'en',
  local_url: '',
};

const MODES = ['cloud', 'local', 'hybrid'];

export async function loadVoiceSettings(): Promise<VoiceSettings> {
  try {
    const { data } = await supabase.from('app_integrations').select('value').eq('key', 'voice').maybeSingle();
    const v = (data?.value ?? {}) as Partial<Record<keyof VoiceSettings, unknown>>;
    const s: VoiceSettings = {
      short_replies: v.short_replies === true,
      cached_phrases: v.cached_phrases === true,
      stt_mode: MODES.includes(v.stt_mode as string) ? (v.stt_mode as VoiceSettings['stt_mode']) : 'cloud',
      tts_mode: MODES.includes(v.tts_mode as string) ? (v.tts_mode as VoiceSettings['tts_mode']) : 'cloud',
      stt_cloud: v.stt_cloud === 'groq' || v.stt_cloud === 'deepgram3' ? v.stt_cloud : 'deepgram',
      stt_language: v.stt_language === 'sw' ? 'sw' : 'en',
      local_url: typeof v.local_url === 'string' ? v.local_url.replace(/\/$/, '') : '',
    };
    // Without a hub server address, "local" has nowhere to go: stay on the cloud.
    if (!s.local_url) {
      s.stt_mode = 'cloud';
      s.tts_mode = 'cloud';
    }
    return s;
  } catch (err) {
    console.error('[voice] could not load voice settings, using defaults', err);
    return VOICE_DEFAULTS;
  }
}

/** One short line for the usage log, so the cost report can compare sessions by settings. */
export function settingsLabel(s: VoiceSettings): string {
  const on = [s.short_replies && 'short_replies', s.cached_phrases && 'cached_phrases'].filter(Boolean);
  return [...on, `stt=${s.stt_mode}:${s.stt_cloud}:${s.stt_language}`, `tts=${s.tts_mode}`].join(',');
}

/** True when anything differs from the old behaviour (the report's "before" group has none of these). */
export const changedFromDefaults = (s: VoiceSettings) =>
  s.short_replies || s.cached_phrases || s.stt_mode !== 'cloud' || s.tts_mode !== 'cloud' || s.stt_cloud !== 'deepgram' || s.stt_language !== 'en';

export const SHORT_REPLIES_RULE =
  'Keep every spoken turn short: at most 2 or 3 short sentences (about 40 words), then stop and let the learner talk. ' +
  'Only say more when a learner asks you to explain more, asks "why" or "how", or is clearly stuck; even then, explain in small steps and check in between them. ' +
  'Put detail on the teaching screen instead of saying it all aloud.';

export function makeStt(s: VoiceSettings, vad: VAD) {
  const lang = s.stt_language;
  const cloud =
    s.stt_cloud === 'groq'
      ? // Whisper is not streaming: the VAD cuts speech into utterances and only speech is sent and billed.
        openai.STT.withGroq({ model: 'whisper-large-v3-turbo', language: lang })
      : s.stt_cloud === 'deepgram3'
        ? // nova-3: same price as nova-2, and it understands Kiswahili (docs/voice-stt-results.md).
          new deepgram.STT({ model: 'nova-3', language: lang })
        : new deepgram.STT({ model: 'nova-2', language: 'en' }); // nova-2 has no Kiswahili
  if (s.stt_mode === 'cloud') return cloud;
  // The hub server speaks the same API as OpenAI's /v1/audio/transcriptions (scripts/voice/local_server.py).
  const local = new openai.STT({ baseURL: `${s.local_url}/v1`, apiKey: 'jua-local', model: 'small', language: lang === 'sw' ? 'sw' : 'en', useRealtime: false, detectLanguage: false });
  if (s.stt_mode === 'local') return new sttNs.StreamAdapter(local, vad);
  return new sttNs.FallbackAdapter({ sttInstances: [local, cloud], vad, attemptTimeoutMs: 4000, maxRetryPerSTT: 0 });
}

export function makeTts(s: VoiceSettings, voiceOverride?: string | null) {
  // Male voice to match the avatar face (see index.ts); a programme tutor speaks with its own voice.
  const cloud = new deepgram.TTS({ model: voiceOverride && /^aura-2-[a-z]+-en$/.test(voiceOverride) ? voiceOverride : 'aura-2-orpheus-en' });
  if (s.tts_mode === 'cloud') return cloud;
  const local = new openai.TTS({ baseURL: `${s.local_url}/v1`, apiKey: 'jua-local', model: 'piper', voice: 'alloy' as never, speed: 1 });
  if (s.tts_mode === 'local') return local;
  return new ttsNs.FallbackAdapter({ ttsInstances: [local, cloud], maxRetryPerTTS: 0 });
}

/**
 * Audio for fixed lines, made once and kept on disk (per deployment), so each class replays it instead
 * of paying to synthesise the same words again. Keyed by voice and text: change either and it is remade.
 */
type Saved = { sampleRate: number; channels: number; pcm: string };
const CACHE_DIR = join(tmpdir(), 'jua-tts-cache');

export class PhraseCache {
  /** Characters replayed from the cache this session (the usage log counts them as saved). */
  savedChars = 0;
  constructor(private readonly tts: ttsNs.TTS) {}

  private key(text: string) {
    return createHash('sha1').update(`${this.tts.label}|${text}`).digest('hex');
  }

  /** The line's audio frames, from the cache, or synthesised now (and saved for next time). */
  async frames(text: string): Promise<AudioFrame[]> {
    const file = join(CACHE_DIR, `${this.key(text)}.json`);
    try {
      const saved = JSON.parse(await readFile(file, 'utf8')) as Saved;
      const pcm = new Int16Array(Buffer.from(saved.pcm, 'base64').buffer.slice(0));
      this.savedChars += text.length;
      return chunk(pcm, saved.sampleRate, saved.channels);
    } catch {
      // not cached yet
    }
    const parts: AudioFrame[] = [];
    for await (const a of this.tts.synthesize(text)) parts.push(a.frame);
    if (!parts.length) return parts;
    const { sampleRate, channels } = parts[0];
    const all = new Int16Array(parts.reduce((n, f) => n + f.data.length, 0));
    let at = 0;
    for (const f of parts) {
      all.set(f.data, at);
      at += f.data.length;
    }
    await mkdir(CACHE_DIR, { recursive: true }).catch(() => undefined);
    await writeFile(file, JSON.stringify({ sampleRate, channels, pcm: Buffer.from(all.buffer).toString('base64') } satisfies Saved)).catch(() => undefined);
    return parts;
  }

  /** A stream for session.say(text, { audio }). */
  async stream(text: string): Promise<ReadableStream<AudioFrame>> {
    const frames = await this.frames(text);
    return new ReadableStream<AudioFrame>({
      start(c) {
        for (const f of frames) c.enqueue(f);
        c.close();
      },
    });
  }
}

/** 20 ms frames, the size LiveKit's audio output expects. */
function chunk(pcm: Int16Array, sampleRate: number, channels: number): AudioFrame[] {
  const per = (sampleRate / 50) * channels;
  const out: AudioFrame[] = [];
  for (let i = 0; i < pcm.length; i += per) {
    const d = pcm.slice(i, Math.min(i + per, pcm.length));
    out.push(new AudioFrame(d, sampleRate, channels, d.length / channels));
  }
  return out;
}

export const FIXED = {
  windDown: "We have about three minutes left, so let's start wrapping up.",
  goodbye: "That's our time for today. Well done, everyone, and see you next class!",
};

/**
 * Voice tutoring cost per learner-hour, from session_usage_log (one row per session and component,
 * written by apps/agent/src/cost-tracking.ts). Plain TypeScript with no imports, so both the admin page
 * and `node scripts/voice_cost_report.mjs` use the same numbers.
 *
 * List prices in US$, checked 2026-12-08. Sources disagree on two of them, so the higher figure is used:
 * - LiveKit Cloud agent session: $0.01 per minute (free on the Build plan up to 1,000 minutes a month).
 * - Deepgram nova-2/nova-3 streaming STT: $0.0077 per minute (regular; $0.0048 is a promotion).
 * - Deepgram Aura-2 TTS: $0.030 per 1,000 characters (Aura-1: $0.015).
 * - Groq gpt-oss-20b: $0.17 per million input tokens, $0.50 per million output (published figures range $0.075–0.17 / $0.30–0.50).
 * - Groq llama-3.1-8b-instant: $0.05 / $0.08 per million.
 * - Groq whisper-large-v3-turbo: $0.04 per hour of speech; whisper-large-v3: $0.111.
 * - Local (hub) speech: $0 per use; the hardware is a one-off cost (docs/voice-and-common-voice-plan.md).
 */
export const PRICES = {
  agentPerMin: 0.01,
  stt: { 'nova-2': 0.0077, 'nova-3': 0.0077, 'whisper-large-v3-turbo': 0.04 / 60, 'whisper-large-v3': 0.111 / 60, local: 0 } as Record<string, number>,
  ttsPer1k: { 'aura-2': 0.03, 'aura-1': 0.015, local: 0 } as Record<string, number>,
  llmPerM: { 'gpt-oss-20b': [0.17, 0.5], 'llama-3.1-8b-instant': [0.05, 0.08] } as Record<string, [number, number]>,
};

export type UsageRow = {
  session_id: string;
  usage_type: string;
  provider: string;
  model: string | null;
  input_tokens: number;
  output_tokens: number;
  characters_count: number;
  audio_duration_ms: number;
};

const sttRate = (model: string | null) => PRICES.stt[Object.keys(PRICES.stt).find((k) => (model ?? '').includes(k)) ?? 'nova-2'];
const ttsRate = (model: string | null) => (/local|piper/.test(model ?? '') ? 0 : /aura-2/.test(model ?? '') ? PRICES.ttsPer1k['aura-2'] : /aura/.test(model ?? '') ? PRICES.ttsPer1k['aura-1'] : PRICES.ttsPer1k['aura-2']);
const llmRate = (model: string | null) => PRICES.llmPerM[Object.keys(PRICES.llmPerM).find((k) => (model ?? '').includes(k)) ?? 'gpt-oss-20b'];

export type CostSummary = {
  sessions: number;
  hours: number;
  perHour: { livekit: number; stt: number; tts: number; llm: number; total: number };
  usagePerHour: { sttMinutes: number; ttsChars: number; tokensIn: number; tokensOut: number; cachedChars: number };
};

/** Cost per hour of tutoring for a set of sessions, repriced at today's list prices. */
export function summarise(rows: UsageRow[]): CostSummary {
  const sessions = new Set(rows.map((r) => r.session_id)).size;
  let ms = 0, livekit = 0, stt = 0, tts = 0, llm = 0, sttMin = 0, chars = 0, tin = 0, tout = 0, cached = 0;
  for (const r of rows) {
    if (r.usage_type === 'agent_session') {
      ms += r.audio_duration_ms;
      livekit += (r.audio_duration_ms / 60_000) * PRICES.agentPerMin;
    } else if (r.usage_type === 'stt') {
      sttMin += r.audio_duration_ms / 60_000;
      stt += (r.audio_duration_ms / 60_000) * sttRate(r.model);
    } else if (r.usage_type === 'tts') {
      chars += r.characters_count;
      tts += (r.characters_count / 1000) * ttsRate(r.model);
    } else if (r.usage_type === 'tts_cached') {
      cached += r.characters_count;
    } else if (r.usage_type === 'llm') {
      const [i, o] = llmRate(r.model);
      tin += r.input_tokens;
      tout += r.output_tokens;
      llm += (r.input_tokens * i + r.output_tokens * o) / 1e6;
    }
  }
  const hours = ms / 3_600_000 || 1;
  const per = (v: number) => v / hours;
  return {
    sessions,
    hours: ms / 3_600_000,
    perHour: { livekit: per(livekit), stt: per(stt), tts: per(tts), llm: per(llm), total: per(livekit + stt + tts + llm) },
    usagePerHour: { sttMinutes: per(sttMin), ttsChars: per(chars), tokensIn: per(tin), tokensOut: per(tout), cachedChars: per(cached) },
  };
}

/** The settings a session ran with, from its 'settings' row (written by the agent from 2026-12-08). */
export function sessionSettings(rows: UsageRow[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rows) if (r.usage_type === 'settings') m.set(r.session_id, r.model ?? '');
  return m;
}

import Anthropic from '@anthropic-ai/sdk';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Claude, for the work where quality matters most: marking assignments, feedback on writing, session
 * reports, the lesson helper and practice. Returns null when it cannot answer (no ANTHROPIC_API_KEY,
 * credits used up, an error), and the caller then uses its Groq fallback, so learners never see a failure.
 *
 * One model per feature, each set by its own env var; CLAUDE_MODEL, when set, overrides them all
 * (to switch every feature back to one model in one step).
 */
export type Feature = 'chat' | 'tutor' | 'practice' | 'grading' | 'essay' | 'reports';

const MODELS: Record<Feature, { env: string; fallback: string }> = {
  chat: { env: 'CLAUDE_MODEL_CHAT', fallback: 'claude-haiku-5-5' }, // lesson help chat
  tutor: { env: 'CLAUDE_MODEL_TUTOR', fallback: 'claude-haiku-5-5' }, // the programme AI tutors' answers (certified per model)
  practice: { env: 'CLAUDE_MODEL_PRACTICE', fallback: 'claude-haiku-5-5' }, // practice tutor and writing checks
  grading: { env: 'CLAUDE_MODEL_GRADING', fallback: 'claude-sonnet-5-5' }, // marking assignments and capstones
  essay: { env: 'CLAUDE_MODEL_ESSAY', fallback: 'claude-sonnet-5-5' }, // essay feedback
  reports: { env: 'CLAUDE_MODEL_REPORTS', fallback: 'claude-sonnet-5-5' }, // office-hour session reports
};

export const modelFor = (f: Feature) => process.env.CLAUDE_MODEL || process.env[MODELS[f].env] || MODELS[f].fallback;

/** Chat and practice answer at once; grading, essays and reports keep their (low) effort with thinking on. */
const QUICK: Feature[] = ['chat', 'practice'];

/** Thinking off where the model allows it: Haiku takes "disabled"; Sonnet 5.5 rejects that and takes "between_tools"; Opus 5.5 can't turn it off. */
function thinkingOff(model: string) {
  if (model.includes('haiku')) return { type: 'disabled' as const };
  if (model.includes('sonnet-5-5')) return { type: 'between_tools' } as unknown as { type: 'disabled' };
  return undefined;
}

/** A system prompt in parts: fixed parts first, marked `cache` so repeat requests read them from the prompt cache. */
export type SystemPart = { text: string; cache?: boolean };

export type ClaudeAsk = {
  feature: Feature;
  system?: string | SystemPart[];
  messages: { role: 'user' | 'assistant'; content: string }[];
  schema?: Record<string, unknown>;
  maxTokens?: number;
  /** Also cache the conversation so far (multi-turn chats). */
  cacheConversation?: boolean;
};

/** The request body, shared by askClaude and the quality checks. */
export function claudeRequest(o: ClaudeAsk) {
  const model = modelFor(o.feature);
  // The first message must come from the learner.
  const messages = o.messages.slice(Math.max(0, o.messages.findIndex((m) => m.role === 'user')));
  const parts = typeof o.system === 'string' ? [{ text: o.system }] : (o.system ?? []);
  const system = parts.filter((p) => p.text).map((p) => ({ type: 'text' as const, text: p.text, ...(p.cache ? { cache_control: { type: 'ephemeral' as const } } : {}) }));
  const quick = QUICK.includes(o.feature);
  const thinking = quick ? thinkingOff(model) : undefined;
  return {
    model,
    max_tokens: o.maxTokens ?? 2000,
    ...(system.length ? { system } : {}),
    messages,
    ...(thinking ? { thinking } : {}),
    ...(o.cacheConversation ? { cache_control: { type: 'ephemeral' as const } } : {}),
    output_config: { effort: 'low' as const, ...(o.schema ? { format: { type: 'json_schema' as const, schema: o.schema } } : {}) },
  };
}

export async function askClaude(o: ClaudeAsk): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  try {
    const client = new Anthropic({ apiKey, timeout: 40_000, maxRetries: 1 });
    const r = await client.messages.create(claudeRequest(o) as Parameters<typeof client.messages.create>[0] & { stream?: false });
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') return null;
    const text = r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
    void noteCredit(true);
    return text || null;
  } catch (e) {
    const msg = (e as Error).message ?? '';
    console.error('claude unavailable', msg);
    if (/credit balance is too low|billing/i.test(msg)) void noteCredit(false);
    return null;
  }
}

/**
 * Whether Claude's credit has run out, for the monitor (/api/cron/ai-status). Written only when it
 * changes (remembered per copy of the site), so normal answers cost no extra database writes.
 */
let creditKnown: boolean | null = null;
async function noteCredit(ok: boolean) {
  if (creditKnown === ok) return;
  creditKnown = ok;
  try {
    const admin = createAdminClient();
    const { data } = await admin.from('app_integrations').select('value').eq('key', 'claude_credit').maybeSingle();
    const was = ((data?.value ?? {}) as { empty_since?: string | null }).empty_since ?? null;
    if (ok === !was) return;
    await admin.from('app_integrations').upsert({ key: 'claude_credit', value: { empty_since: ok ? null : new Date().toISOString() }, updated_at: new Date().toISOString() });
  } catch {
    creditKnown = null;
  }
}

const str = { type: 'string' };
export const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const REVIEW_SCHEMA = obj({ score: { type: 'integer' }, feedback: str });
export const WRITING_SCHEMA = obj({ praise: str, corrections: { type: 'array', items: str }, level: { type: 'integer' } });
export const EMAIL_SCHEMA = obj({ subject: { type: 'boolean' }, greeting: { type: 'boolean' }, closing: { type: 'boolean' }, praise: str, corrections: { type: 'array', items: str } });

import Anthropic from '@anthropic-ai/sdk';

/**
 * Claude, for the work where quality matters most: marking assignments, feedback on writing, and the
 * lesson helper. Returns null when it cannot answer (no ANTHROPIC_API_KEY, credits used up, an error),
 * and the caller then uses the usual model, so learners never see a failure.
 */
const MODEL = () => process.env.CLAUDE_MODEL || 'claude-opus-5-5';

export async function askClaude(o: { system?: string; messages: { role: 'user' | 'assistant'; content: string }[]; schema?: Record<string, unknown>; maxTokens?: number }): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  // The first message must come from the learner.
  const messages = o.messages.slice(Math.max(0, o.messages.findIndex((m) => m.role === 'user')));
  try {
    const client = new Anthropic({ apiKey, timeout: 40_000, maxRetries: 1 });
    const r = await client.messages.create({
      model: MODEL(),
      max_tokens: o.maxTokens ?? 2000,
      ...(o.system ? { system: o.system } : {}),
      messages,
      output_config: { effort: 'low', ...(o.schema ? { format: { type: 'json_schema' as const, schema: o.schema } } : {}) },
    });
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') return null;
    const text = r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
    return text || null;
  } catch (e) {
    console.error('claude unavailable', (e as Error).message);
    return null;
  }
}

const str = { type: 'string' };
export const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const REVIEW_SCHEMA = obj({ score: { type: 'integer' }, feedback: str });
export const WRITING_SCHEMA = obj({ praise: str, corrections: { type: 'array', items: str }, level: { type: 'integer' } });
export const EMAIL_SCHEMA = obj({ subject: { type: 'boolean' }, greeting: { type: 'boolean' }, closing: { type: 'boolean' }, praise: str, corrections: { type: 'array', items: str } });

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * The last safety net for Jua's AI help. Every feature asks Claude first and Groq second; Groq's
 * account has a small daily limit, so when it refuses (limit reached, outage, no key) the same
 * question goes to Cloudflare Workers AI (Llama 3.3 70B), answered in the same shape. Learners get
 * a slightly simpler answer instead of an error.
 *
 * Use `groqChat(init)` exactly like `fetch('https://api.groq.com/openai/v1/chat/completions', init)`.
 *
 * Cost: Workers AI is billed by "neurons" past the free 10,000 a day (which Ad studio pictures mostly
 * use). Answers here stop at DAILY_NEURON_CAP a day (about US$0.33), so a bad day costs little.
 */
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
// Neurons per million tokens for this model (Cloudflare's price list).
const IN_PER_M = 26_668;
const OUT_PER_M = 204_805;
export const DAILY_NEURON_CAP = 30_000;
const USAGE_KEY = 'ai_text_fallback';

type Msg = { role: string; content: string };
type Body = { messages?: Msg[]; max_tokens?: number; max_completion_tokens?: number; temperature?: number; response_format?: { type?: string } };
type AiBinding = { run(model: string, input: Record<string, unknown>): Promise<{ response?: unknown; usage?: { prompt_tokens?: number; completion_tokens?: number } }> };

const day = () => new Date().toISOString().slice(0, 10);

async function usage() {
  const { data } = await createAdminClient().from('app_integrations').select('value').eq('key', USAGE_KEY).maybeSingle();
  const v = (data?.value ?? {}) as { day?: string; neurons?: number; answers?: number };
  return v.day === day() ? { neurons: Number(v.neurons) || 0, answers: Number(v.answers) || 0 } : { neurons: 0, answers: 0 };
}

/** The first JSON object in a model's answer (it may wrap it in a code block or a sentence). */
function jsonOnly(text: string) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return text;
  const inner = text.slice(start, end + 1);
  try {
    JSON.parse(inner);
    return inner;
  } catch {
    return text;
  }
}

/** Answers an OpenAI-style chat request with Workers AI. Null when it cannot (no binding, cap reached, error). */
export async function workersAiChat(body: Body): Promise<{ content: string; usage: { prompt_tokens: number; completion_tokens: number } } | null> {
  let ai: AiBinding | undefined;
  try {
    const { env } = await getCloudflareContext({ async: true });
    ai = (env as unknown as { AI?: AiBinding }).AI;
  } catch {
    return null;
  }
  if (!ai || !body.messages?.length) return null;
  const u = await usage().catch(() => ({ neurons: 0, answers: 0 }));
  if (u.neurons >= DAILY_NEURON_CAP) {
    console.error('workers ai fallback: daily cap reached');
    return null;
  }
  const wantsJson = body.response_format?.type === 'json_object';
  const messages = wantsJson ? [...body.messages, { role: 'system', content: 'Answer with one JSON object only: no words before or after it, no code block.' }] : body.messages;
  try {
    const r = await ai.run(MODEL, { messages, max_tokens: Math.min(body.max_tokens ?? body.max_completion_tokens ?? 800, 2000), temperature: body.temperature ?? 0.4 });
    const raw = typeof r.response === 'string' ? r.response : r.response == null ? '' : JSON.stringify(r.response);
    const content = wantsJson ? jsonOnly(raw.trim()) : raw.trim();
    if (!content) return null;
    const chars = messages.reduce((n, m) => n + String(m.content ?? '').length, 0);
    const pt = r.usage?.prompt_tokens ?? Math.ceil(chars / 4);
    const ct = r.usage?.completion_tokens ?? Math.ceil(content.length / 4);
    const neurons = Math.ceil((pt * IN_PER_M + ct * OUT_PER_M) / 1_000_000);
    await createAdminClient()
      .from('app_integrations')
      .upsert({ key: USAGE_KEY, value: { day: day(), neurons: u.neurons + neurons, answers: u.answers + 1 }, updated_at: new Date().toISOString() })
      .then(
        () => undefined,
        () => undefined,
      );
    return { content, usage: { prompt_tokens: pt, completion_tokens: ct } };
  } catch (e) {
    console.error('workers ai fallback failed', e instanceof Error ? e.message : e);
    return null;
  }
}

/** Like fetch() to Groq's chat endpoint, with Workers AI answering when Groq cannot. */
export async function groqChat(init: RequestInit): Promise<Response> {
  let groq: Response | null = null;
  // AI_FALLBACK_TEST=1 (preview versions only) skips Groq, to test the safety net.
  if (process.env.GROQ_API_KEY && process.env.AI_FALLBACK_TEST !== '1') {
    groq = await fetch(GROQ_URL, init).catch(() => null);
    // A good answer, or a mistake in our own request (4xx other than limits and keys): Groq's answer stands.
    if (groq && (groq.ok || (groq.status >= 400 && groq.status < 500 && ![401, 403, 413, 429].includes(groq.status)))) return groq;
  }
  let body: Body = {};
  try {
    body = JSON.parse(String(init.body ?? '{}')) as Body;
  } catch {
    /* not JSON: nothing to fall back with */
  }
  const out = await workersAiChat(body);
  if (!out) return groq ?? new Response(JSON.stringify({ error: { message: 'AI help is not available just now.' } }), { status: 503, headers: { 'content-type': 'application/json' } });
  console.log('groq unavailable: answered by workers ai', groq?.status ?? 'no key');
  return new Response(JSON.stringify({ model: MODEL, choices: [{ index: 0, message: { role: 'assistant', content: out.content }, finish_reason: 'stop' }], usage: out.usage }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

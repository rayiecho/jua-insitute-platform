// Measures how long the tutor's spoken replies are, with and without the short-replies rule.
//   npx tsx scripts/measure-replies.ts
// Uses the real group-class system prompt (built for a class id that does not exist, so no learner
// names are included), the same model as the live tutor, and 12 typical learner turns. Each condition
// is a separate conversation, run twice. Reply characters drive the text-to-speech cost.
import '../src/env.js';
import { buildGroupOpeningContext } from '../src/continuity.js';
import { SHORT_REPLIES_RULE } from '../src/providers.js';

const TURNS = [
  "Hello, I'm ready to start.",
  'What is a computer file?',
  "I don't understand the difference between Save and Save As.",
  'ok',
  'Can you explain what a folder is?',
  'Why do I need a strong password?',
  'yes',
  'How do I attach a file to an email?',
  'I think RAM is where my files are stored forever.',
  'Say more about that, please.',
  'What is the cloud?',
  'Thank you.',
];

// Stand-ins for the live class's tools, so the model behaves as it does in class. Only spoken text is counted.
const tool = (name: string, description: string, props: Record<string, unknown>) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties: props } } });
const TOOLS = [
  tool('showSlide', 'Show a slide on the teaching screen', { title: { type: 'string' }, points: { type: 'array', items: { type: 'string' } } }),
  tool('showCode', 'Show code on the teaching screen', { code: { type: 'string' }, run: { type: 'boolean' } }),
  tool('showQuiz', 'Show a multiple-choice question to everyone', { question: { type: 'string' }, options: { type: 'array', items: { type: 'string' } } }),
  tool('callOn', 'Ask a named learner a question', { name: { type: 'string' }, question: { type: 'string' } }),
  tool('endClass', 'End the class', {}),
];

type Msg = { role: string; content: string | null; tool_calls?: { id: string; function: { name: string } }[]; tool_call_id?: string };

async function call(messages: Msg[]) {
  for (let i = 0; i < 12; i++) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      signal: AbortSignal.timeout(60_000),
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai/gpt-oss-20b', messages, tools: TOOLS }),
    }).catch((e: Error) => ({ ok: false, status: 0, text: async () => e.message, json: async () => null }) as unknown as Response);
    if (res.ok) return (await res.json()) as { choices: { message: Msg }[]; usage: { prompt_tokens: number; completion_tokens: number } };
    console.error('groq', res.status, (await res.text()).slice(0, 160));
    await new Promise((r) => setTimeout(r, 20000));
  }
  throw new Error('Groq failed');
}

/** One learner turn: the tutor may use tools first; everything it says aloud is collected. */
async function reply(messages: Msg[]) {
  let text = '';
  const usage = { prompt_tokens: 0, completion_tokens: 0 };
  for (let step = 0; step < 4; step++) {
    const j = await call(messages);
    usage.prompt_tokens += j.usage.prompt_tokens;
    usage.completion_tokens += j.usage.completion_tokens;
    const m = j.choices[0].message;
    if (m.content) text += (text ? ' ' : '') + m.content;
    messages.push({ role: 'assistant', content: m.content ?? '', ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}) });
    if (!m.tool_calls?.length) break;
    for (const t of m.tool_calls) messages.push({ role: 'tool', tool_call_id: t.id, content: 'Done: it is on the screen.' });
  }
  return { text, usage };
}

const base = (await buildGroupOpeningContext('00000000-0000-0000-0000-000000000000')).systemPrompt;
const out: Record<string, { chars: number[]; tokIn: number; tokOut: number; samples: string[] }> = {};
for (const [label, system] of [
  ['before', base],
  ['short_replies', `${base}\n\n${SHORT_REPLIES_RULE}`],
] as const) {
  out[label] = { chars: [], tokIn: 0, tokOut: 0, samples: [] };
  for (let run = 0; run < 2; run++) {
    const messages: Msg[] = [{ role: 'system', content: system }];
    for (const t of TURNS) {
      messages.push({ role: 'user', content: t });
      const r = await reply(messages);
      out[label].chars.push(r.text.length);
      out[label].tokIn += r.usage.prompt_tokens;
      out[label].tokOut += r.usage.completion_tokens;
      if (run === 0 && ['What is a computer file?', 'Say more about that, please.'].includes(t)) out[label].samples.push(`${t} -> ${r.text}`);
    }
  }
}
const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
for (const [k, v] of Object.entries(out)) console.log(JSON.stringify({ condition: k, turns: v.chars.length, avgChars: Math.round(avg(v.chars)), maxChars: Math.max(...v.chars), tokIn: v.tokIn, tokOut: v.tokOut }));
console.log(`TTS characters cut by ${Math.round(100 * (1 - avg(out.short_replies.chars) / avg(out.before.chars)))}%`);
for (const [k, v] of Object.entries(out)) for (const s of v.samples) console.log(`\n[${k}] ${s.slice(0, 700)}`);

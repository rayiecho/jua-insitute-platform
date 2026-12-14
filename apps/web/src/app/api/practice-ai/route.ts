import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { rateLimited, requireUser } from '@/lib/auth/guards';
import { EMAIL_SCHEMA, WRITING_SCHEMA, askClaude } from '@/lib/claude';

/**
 * The practice AI for "AI for everyday life" (ai-chat-sim). Jua's own tutor model behind a safety
 * prompt: short, simple English (or Swahili when asked), no medical doses or diagnoses, no legal or
 * financial instructions, never asks for personal data. Chats are not stored.
 *
 *   { action: 'chat', messages, context?, image? }   → { reply }
 *   { action: 'judge', message, previous? }          → { task, context, format, follow_up, follow_up_types, swahili, quiz_me, feedback_request }
 *   { action: 'draft', request, facts }               → { draft, false_claim }
 */

const CHAT_MODEL = 'openai/gpt-oss-20b';
const VISION_MODEL = 'qwen/qwen3.8-27b';

const SAFETY = `You are "Jua Practice AI", a friendly AI assistant that learners at Jua Institute (rural Kenya and Rwanda) use to practise using AI.
Rules:
- Use short, simple English. If the learner writes in Swahili or asks for Swahili, answer in Swahili.
- Keep answers under 150 words unless asked for more. Use local, everyday examples (shillings or francs, the duka, the chama, farming, school).
- Never give medicine doses or diagnose illness, and never give legal or financial instructions: give general information and say who to ask (a nurse, doctor, vet, lawyer, the bank or SACCO).
- Never ask for personal details (full name, phone number, ID number, PIN, address). If the learner shares one, remind them gently not to.
- You can make mistakes: when facts or numbers matter, suggest checking with a trusted source.
- If asked what model you are, say you are Jua's practice AI.`;

const FEEDBACK_ONLY = `This learner is writing their own text (for example their mission paragraph). Give FEEDBACK ONLY:
- Point to sentences that are unclear, too long, or missing something (the problem, why them, their idea, proof, the next step), and ask short questions that help them improve it.
- NEVER rewrite, correct, complete or improve their text for them. Never write a new version, new sentences, or example sentences they could copy.
- If they ask you to rewrite it or write it for them, say kindly that the words must be their own, and give feedback instead.
- At most 6 short bullet points.`;
const FEEDBACK_FALLBACK = 'I can only give feedback: the words must be your own. Read your paragraph again: does it say clearly what the problem is, why you care, your idea, one piece of proof, and your next step? Which sentence would a stranger find hardest to understand?';
/** A reply that hands the learner a new version of their text. */
function looksRewritten(reply: string) {
  if (/here('s| is) (a |an |your )?(revised|rewritten|improved|better|new|polished|edited) (version|paragraph|draft|text)|revised version|rewritten version|improved version/i.test(reply)) return true;
  // A long paragraph that is not questions or bullet points.
  return reply.split(/\n\s*\n/).some((p) => !/^\s*([-*•]|\d+[.)])/.test(p) && (p.match(/\S+/g) ?? []).length >= 60 && !p.includes('?'));
}

async function groq(body: Record<string, unknown>) {
  // The chat model thinks before it answers: keep that short, and leave room for it, or a JSON answer
  // is cut off and refused. Two more tries, because a refused answer usually comes out right the next time.
  const full = body.model === CHAT_MODEL ? { ...body, reasoning_effort: 'low', max_tokens: Number(body.max_tokens ?? 500) + 600 } : body;
  for (let i = 0; ; i++) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(full),
    });
    if (res.ok) {
      const j = await res.json();
      return String(j.choices?.[0]?.message?.content ?? '').trim();
    }
    if (i >= 2 || (res.status !== 400 && res.status < 500)) throw new Error(`AI request failed (${res.status})`);
  }
}

export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const { denied } = await requireUser();
  // Signed-in learners only (paid AI); the local lesson preview may use it without signing in.
  if (denied && process.env.NODE_ENV !== 'development') return denied;
  if (await rateLimited(request, 'practice-ai', 60, 10 * 60_000)) return NextResponse.json({ error: 'Too many messages at once. Take a short break and try again.' }, { status: 429 });
  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: 'The practice AI is not set up.' }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 4_000_000) return NextResponse.json({ error: 'That is too big. Try a smaller photo.' }, { status: 413 });
  const b = JSON.parse(raw || '{}') as {
    action?: string;
    messages?: { role: 'user' | 'assistant'; content: string }[];
    context?: string;
    image?: string;
    message?: string;
    previous?: string;
    request?: string;
    facts?: string;
    feedback_only?: boolean;
  };

  try {
    if (b.action === 'chat') {
      const msgs = (b.messages ?? []).slice(-12).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 4000) }));
      if (!msgs.length) return NextResponse.json({ error: 'messages is required' }, { status: 400 });
      const system = b.context ? `${SAFETY}\n\nInformation the learner can see on a card in their lesson:\n${b.context.slice(0, 2000)}` : SAFETY;
      if (b.image && /^data:image\/(png|jpe?g|webp);base64,/.test(b.image)) {
        const last = msgs.pop()!;
        const reply = await groq({
          model: VISION_MODEL,
          max_tokens: 500,
          messages: [{ role: 'system', content: system }, ...msgs, { role: 'user', content: [{ type: 'text', text: last.content || 'What is in this photo?' }, { type: 'image_url', image_url: { url: b.image } }] }],
        });
        return NextResponse.json({ reply: reply.replace(/<think>[\s\S]*?<\/think>/g, '').trim() });
      }
      if (b.feedback_only) {
        // The learner's own writing: feedback only. The AI must never write it for them.
        const strict = `${system}\n\n${FEEDBACK_ONLY}`;
        for (let i = 0; i < 2; i++) {
          const reply = await groq({ model: CHAT_MODEL, max_tokens: 500, messages: [{ role: 'system', content: i ? `${strict}\nYour last answer rewrote the learner's text. Do not do that.` : strict }, ...msgs] });
          if (!looksRewritten(reply)) return NextResponse.json({ reply });
        }
        return NextResponse.json({ reply: FEEDBACK_FALLBACK });
      }
      const reply = await groq({ model: CHAT_MODEL, max_tokens: 600, messages: [{ role: 'system', content: system }, ...msgs] });
      return NextResponse.json({ reply });
    }

    if (b.action === 'judge') {
      const out = await groq({
        model: CHAT_MODEL,
        max_tokens: 300,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You judge one message a learner sent to an AI assistant. Reply only JSON:
{"task":bool,"context":bool,"format":bool,"follow_up":bool,"follow_up_types":[...],"swahili":bool,"quiz_me":bool,"feedback_request":bool}
- task: it says what to produce or do (write, explain, list, plan, translate...).
- context: it gives who it is for, why, or the situation or details (names, place, amounts, purpose).
- format: it says length, tone, layout or style (e.g. "under 100 words", "polite", "as a table", "3 bullet points", "simple words").
- follow_up: it asks to change or improve the previous answer (only if a previous answer is given).
- follow_up_types: any of "shorter","simpler","example","format","tone","fix","context" that the follow-up asks for. "fix" = it points out a mistake or asks to correct or change something; "context" = it adds details about the learner's own situation.
- swahili: the message is mostly Swahili.
- quiz_me: it asks the AI to quiz or test them.
- feedback_request: it asks the AI to check their work or say what is wrong with it.`,
          },
          { role: 'user', content: `Previous AI answer: ${b.previous ? b.previous.slice(0, 1500) : '(none)'}\n\nLearner message: ${String(b.message ?? '').slice(0, 2000)}` },
        ],
      });
      return NextResponse.json(JSON.parse(out || '{}'));
    }

    if (b.action === 'draft') {
      // A draft from the facts card with exactly one invented claim, so learners practise checking AI.
      const out = await groq({
        model: CHAT_MODEL,
        max_tokens: 900,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You write practice drafts for learners. Write what the learner asks for, in simple English, using the facts given, but include exactly ONE extra claim that is NOT in the facts (for example a certificate, a job or a skill they never had). Reply only JSON: {"draft": "...", "false_claim": "..."} where false_claim is a short phrase of 3 to 8 words copied exactly from the draft.',
          },
          { role: 'user', content: `Facts: ${String(b.facts ?? '').slice(0, 1500)}\n\nRequest: ${String(b.request ?? '').slice(0, 1000)}` },
        ],
      });
      const j = JSON.parse(out || '{}') as { draft?: string; false_claim?: string };
      if (!j.draft || !j.false_claim || !j.draft.includes(j.false_claim)) return NextResponse.json({ error: 'draft not usable' }, { status: 502 });
      return NextResponse.json(j);
    }
    // ---------------------------------------------------------------- English practice
    const TUTOR = 'You are a kind English tutor at Jua Institute for adult beginners in Kenya and Rwanda. Use very simple English.';
    if (b.action === 'writing') {
      const placement = Boolean((b as { placement?: boolean }).placement);
      const ask = {
        model: CHAT_MODEL,
        max_tokens: 500,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${TUTOR} Give feedback on the learner's writing. Reply only JSON: {"praise":"one sentence about what is good","corrections":["up to 2 short corrections, each showing the wrong part and the right version"],"level":1-4}. Level (for placement): 1 beginner, 2 elementary, 3 intermediate, 4 upper intermediate.${placement ? '' : ' The task was: ' + String((b as { task?: string }).task ?? '').slice(0, 400)}`,
          },
          { role: 'user', content: String(b.message ?? '').slice(0, 3000) },
        ],
      };
      const out = (await askClaude({ feature: 'practice', system: [{ text: ask.messages[0].content, cache: true }], messages: [{ role: 'user', content: ask.messages[1].content }], schema: WRITING_SCHEMA })) ?? (await groq(ask));
      return NextResponse.json(JSON.parse(out || '{}'));
    }
    if (b.action === 'reply') {
      // A role-play turn: is the learner's answer a relevant reply? Then the tutor's next line.
      const r = b as { line?: string; next?: string; role?: string };
      const out = await groq({
        model: CHAT_MODEL,
        max_tokens: 250,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${TUTOR} You are role-playing: ${String(r.role ?? 'a friendly person').slice(0, 300)}. You said: "${String(r.line ?? '').slice(0, 300)}". Reply only JSON: {"relevant":bool,"tip":"one short, kind tip if the English could be better, else empty","say":"what you say next (one short sentence)${r.next ? `, leading into: ${String(r.next).slice(0, 200)}` : ', ending politely'}"}. relevant = the learner answered what you said, even with small mistakes.`,
          },
          { role: 'user', content: String(b.message ?? '').slice(0, 1000) },
        ],
      });
      return NextResponse.json(JSON.parse(out || '{}'));
    }
    if (b.action === 'covers') {
      const topics = String((b as { topics?: string }).topics ?? '');
      const out = await groq({
        model: CHAT_MODEL,
        max_tokens: 200,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `A learner recorded a self-introduction. For each topic in [${topics}], say if the transcript mentions it. Reply only JSON: {"topic": bool, ...} using exactly those topic names.` },
          { role: 'user', content: String(b.message ?? '').slice(0, 4000) },
        ],
      });
      return NextResponse.json(JSON.parse(out || '{}'));
    }
    if (b.action === 'email') {
      const ask = {
        model: CHAT_MODEL,
        max_tokens: 400,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${TUTOR} Check a learner's email. Reply only JSON: {"subject":bool,"greeting":bool,"closing":bool,"praise":"one sentence","corrections":["up to 2 short corrections"]}. subject = the subject line is clear; greeting = it starts with a polite greeting; closing = it ends with a polite closing and a name.`,
          },
          { role: 'user', content: String(b.message ?? '').slice(0, 3000) },
        ],
      };
      const out = (await askClaude({ feature: 'practice', system: [{ text: ask.messages[0].content, cache: true }], messages: [{ role: 'user', content: ask.messages[1].content }], schema: EMAIL_SCHEMA })) ?? (await groq(ask));
      return NextResponse.json(JSON.parse(out || '{}'));
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

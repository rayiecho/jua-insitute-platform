import { NextResponse } from 'next/server';
import { rateLimited, requireUser } from '@/lib/auth/guards';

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

async function groq(body: Record<string, unknown>) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const j = await res.json();
  return String(j.choices?.[0]?.message?.content ?? '').trim();
}

export async function POST(request: Request) {
  const { denied } = await requireUser();
  // Signed-in learners only (paid AI); the local lesson preview may use it without signing in.
  if (denied && process.env.NODE_ENV !== 'development') return denied;
  if (rateLimited(request, 'practice-ai', 60, 10 * 60_000)) return NextResponse.json({ error: 'Too many messages at once. Take a short break and try again.' }, { status: 429 });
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
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

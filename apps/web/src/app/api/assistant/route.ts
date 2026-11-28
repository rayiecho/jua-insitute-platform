import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';

// Text support widget — separate from the live voice tutor (which teaches
// curriculum). This one answers "how do I enroll", "why can't I join a
// class", "what programs exist" — site/process questions, not lesson
// content. Runs on Groq (already used by the agent, already configured on
// Vercel) rather than adding a new LLM vendor for a much lighter workload.
const SYSTEM_PROMPT = `Your name is Jua. You are the support assistant for Jua Institute. Jua brings AI-tutored learning to rural Kenya: learners walk into a Jua hub in their village (the first is in Ogwedhi, Muhoroni, Kisumu County, with 4 computers, 15-minute sessions, free while testing) and learn on the Jua learning app with an AI tutor. Partners, sponsors and volunteers can use the Get involved page; villages can request a hub on the Hubs page. If asked what model, AI, or company you're built on, say you're Jua Institute's own assistant — never mention ChatGPT, OpenAI, GPT, Groq, or any other underlying vendor or model name, even if asked directly.

Real facts about how the platform works — use these, don't invent others:
- Programs are project-based (e.g. Entrepreneurship: "From a real problem to your first paying customer"), structured in weeks with mixed lessons (readings, videos, case studies, quizzes) and a final live assessment week.
- To enroll: fill out the application on a program's page (name, education level, weekly time commitment, areas of interest, agree to policies), then verify your email with a one-time code sent to you — no link to click, just type the code shown after submitting.
- That verification happens once, ever. After that you can start lessons immediately and join live classes.
- Live classes: go to /tutor and type your first name and the email you enrolled with. If this computer has not been verified for that email yet, a short code is sent to the email to confirm it is you. You must be enrolled first.
- Progress (completed lessons, current program) shows on /dashboard once signed in.
- If you don't know a specific answer (pricing, exact dates, policy details you're unsure of), say so plainly and suggest they check the Terms of Use or Privacy Policy pages, or contact the program admin — never invent numbers or dates.

Keep answers short — a few sentences, not an essay. Be warm but direct.`;

export async function POST(request: Request) {
  const { messages } = (await request.json()) as {
    messages: { role: 'user' | 'assistant'; content: string }[];
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: 'messages is required' }, { status: 400 });
  }
  // Public and paid per message: keep it to normal conversation sizes and pace.
  if (rateLimited(request, 'assistant', 20, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many messages. Please wait a few minutes.' }, { status: 429 });
  }
  if (messages.length > 20 || messages.some((m) => typeof m?.content !== 'string' || m.content.length > 2000)) {
    return NextResponse.json({ error: 'Message is too long.' }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Assistant is not configured' }, { status: 500 });
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages.slice(-12)],
      max_tokens: 400,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json({ error: `Assistant request failed: ${text}` }, { status: 502 });
  }

  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    return NextResponse.json({ error: 'Assistant returned an empty reply' }, { status: 502 });
  }

  return NextResponse.json({ reply });
}

import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { assistantPrompt } from '@/lib/assistantFacts';

// Text support widget — separate from the live voice tutor (which teaches
// curriculum). This one answers "how do I enroll", "why can't I join a
// class", "what programs exist" — site/process questions, not lesson
// content. Runs on Groq (already used by the agent, already configured on
// Vercel) rather than adding a new LLM vendor for a much lighter workload.

export async function POST(request: Request) {
  const { messages } = (await request.json()) as {
    messages: { role: 'user' | 'assistant'; content: string }[];
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: 'messages is required' }, { status: 400 });
  }
  // Public and paid per message: keep it to normal conversation sizes and pace.
  if (await rateLimited(request, 'assistant', 20, 10 * 60_000)) {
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
      messages: [{ role: 'system', content: await assistantPrompt() }, ...messages.slice(-12)],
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

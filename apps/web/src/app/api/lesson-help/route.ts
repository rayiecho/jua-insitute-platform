import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { askClaude } from '@/lib/claude';
import { rateLimited, requireUser } from '@/lib/auth/guards';

// Contextual, Socratic help scoped to the specific lesson/assignment a
// learner is stuck on — separate from the site-wide ChatWidget (which
// only knows enrollment/navigation, not lesson content) and from the live
// voice tutor (which requires booking a scheduled class). This is the
// "always available, explains concepts, never hands over the answer" layer
// requested directly after a real learner scored 30/100 and didn't know
// what to do next.
export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  const body = await request.json().catch(() => null);
  const { messages, context } = (body ?? {}) as {
    messages?: { role: 'user' | 'assistant'; content: string }[];
    context?: {
      lessonTitle?: string;
      lessonContent?: string;
      assignmentInstructions?: string;
      studentSubmission?: string;
      feedback?: string;
    };
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: 'messages is required' }, { status: 400 });
  }
  // Paid AI: signed-in learners only, with sane limits on size and pace.
  const { denied } = await requireUser();
  if (denied) return denied;
  if (await rateLimited(request, 'lesson-help', 40, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many questions at once. Take a short break and try again.' }, { status: 429 });
  }
  if (messages.length > 30 || JSON.stringify(body).length > 60_000) {
    return NextResponse.json({ error: 'This conversation is too long. Start a new one.' }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Help assistant is not configured' }, { status: 500 });
  }

  // Fixed first (identity and rules, then this lesson's material), cached; the learner's own work after it.
  const RULES = `Your name is Jua. You are the AI tutor at Jua Institute, helping a learner who is stuck on a specific lesson or assignment. If asked what model, AI, or company you're built on, say you're Jua Institute's own tutor — never mention ChatGPT, OpenAI, GPT, Claude, Anthropic, Groq, or any other underlying vendor or model name, even if asked directly.

Rules, non-negotiable:
- NEVER give the direct answer, the corrected code, or the exact text they should submit. Your job is to help them understand the underlying concept well enough to fix it themselves.
- Ask guiding questions and explain the "why" behind the concept, using their actual submission and feedback as the starting point when relevant.
- If they're clearly still lost after a couple of exchanges, say plainly that this might be worth a live session with their tutor, who can see their screen and walk through it together — don't just keep circling.
- Keep answers short and conversational — a few sentences, not a lecture.`;
  const lessonParts: string[] = [];
  if (context?.lessonTitle) lessonParts.push(`Lesson: "${context.lessonTitle}"`);
  if (context?.lessonContent) lessonParts.push(`Lesson material:
${context.lessonContent}`);
  if (context?.assignmentInstructions) lessonParts.push(`Assignment instructions:
${context.assignmentInstructions}`);
  const learnerParts: string[] = [];
  if (context?.studentSubmission) learnerParts.push(`The learner's current submission:
${context.studentSubmission}`);
  if (context?.feedback) learnerParts.push(`Feedback they already received:
${context.feedback}`);
  const lessonText = lessonParts.join('\n\n').slice(0, 22_000);
  const learnerText = learnerParts.join('\n\n').slice(0, 8_000);
  const systemPrompt = [RULES, lessonText, learnerText].filter(Boolean).join('\n\n');

  const better = await askClaude({
    feature: 'chat',
    system: [{ text: `${RULES}\n\n${lessonText}`, cache: true }, { text: learnerText }],
    messages: messages.slice(-12),
    maxTokens: 1500,
    cacheConversation: true,
  });
  if (better) return NextResponse.json({ reply: better }, { headers: { 'x-jua-tier': '1' } });

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'system', content: systemPrompt }, ...messages.slice(-12)],
      max_tokens: 400,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json({ error: `Help assistant request failed: ${text}` }, { status: 502 });
  }

  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    return NextResponse.json({ error: 'Help assistant returned an empty reply' }, { status: 502 });
  }

  return NextResponse.json({ reply });
}

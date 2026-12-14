import { NextResponse } from 'next/server';
import { mayLearn } from '@/lib/learnerGate';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, isAdmin, rateLimited } from '@/lib/auth/guards';
import { bumpDay, kenyaDay, practicePool, recordAnswer } from '@/lib/practice';
import { askClaude } from '@/lib/claude';
import { T } from '@/content/access-text';

/**
 * Practice: check an answer (answers never go to the browser first), mark a flashcard, finish a
 * hands-on task or a weekly challenge, and short AI tutor practice with a daily limit.
 * Only items from the learner's open weeks are accepted.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const norm = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

async function tutorReply(system: string, messages: { role: 'user' | 'assistant'; content: string }[]) {
  const claude = await askClaude({ feature: 'practice', system: [{ text: system, cache: true }], messages, maxTokens: 500, cacheConversation: true });
  if (claude) return claude;
  if (!process.env.GROQ_API_KEY) return null;
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'openai/gpt-oss-20b', reasoning_effort: 'low', max_tokens: 900, messages: [{ role: 'system', content: system }, ...messages] }),
  }).catch(() => null);
  if (!res?.ok) return null;
  const j = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[] };
  return String(j.choices?.[0]?.message?.content ?? '').trim() || null;
}

export async function POST(request: Request) {
  if (!(await mayLearn())) return NextResponse.json({ error: 'Learning opens when you are admitted to the Jua Programme.' }, { status: 403 });
  if (await rateLimited(request, 'practice', 240, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const courseId = String(b.course_id ?? '').slice(0, 40);
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', courseId).maybeSingle();
  if (!enr) return bad('Join the course first.');
  const key = String(b.key ?? '').slice(0, 300);

  switch (b.action) {
    case 'answer': {
      const pool = await practicePool(admin, user.id, courseId, { staff: isAdmin(user.email) });
      const item = pool.items.find((i) => i.key === key);
      if (!item || item.kind !== 'q') return bad('This question is not open for you yet.');
      const right = norm(b.choice) === norm(item.q.answer);
      await recordAnswer(admin, user.id, courseId, key, right, Number(b.seconds) || 20);
      return NextResponse.json({ ok: true, right, answer: item.q.answer, why: item.q.why ?? null });
    }
    case 'card': {
      if (!key.startsWith('g:')) return bad('Unknown card.');
      await recordAnswer(admin, user.id, courseId, key, b.knew === true, 8);
      return NextResponse.json({ ok: true });
    }
    case 'task': {
      await bumpDay(admin, user.id, courseId, { items: 1, correct: 1, seconds: 300 });
      return NextResponse.json({ ok: true });
    }
    case 'challenge': {
      const week = Math.round(Number(b.week) || 0);
      const right = Math.max(0, Math.round(Number(b.right) || 0));
      const total = Math.max(1, Math.round(Number(b.total) || 1));
      const passed = right / total >= 0.8;
      if (passed) await admin.from('practice_cards').upsert({ user_id: user.id, item_key: `c:${courseId}:w${week}`, course_id: courseId, box: 5, due_on: '2999-01-01', seen: 1, right_count: 1, updated_at: new Date().toISOString() });
      return NextResponse.json({ ok: true, passed });
    }
    case 'tutor': {
      const { accessSettings } = await import('@/lib/access');
      const s = await accessSettings(admin);
      const { data: rows } = await admin.from('practice_days').select('tutor_turns').eq('user_id', user.id).eq('day', kenyaDay());
      const used = (rows ?? []).reduce((n, r) => n + (r.tutor_turns ?? 0), 0);
      if (used >= s.tutor_turns_per_day) return NextResponse.json({ ok: false, limit: true, reply: T.practice.tutorLimit });
      // Same view of the weeks as the practice page (staff can look ahead), so the week it offers is accepted.
      const pool = await practicePool(admin, user.id, courseId, { staff: isAdmin(user.email) });
      const week = Math.round(Number(b.week) || 0);
      const lessons = pool.tutorNotes.filter((n) => n.week === week);
      if (!lessons.length) return bad(`Week ${week} is not open for you yet. Go back to Practice and choose one of your open weeks.`);
      const msgs = (Array.isArray(b.messages) ? b.messages : [])
        .slice(-10)
        .map((m) => ({ role: (m as { role?: string }).role === 'assistant' ? ('assistant' as const) : ('user' as const), content: String((m as { content?: unknown }).content ?? '').slice(0, 800) }))
        .filter((m) => m.content);
      if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return bad('Type a message first.');
      const system = `You are Jua's practice tutor for ${pool.access.course.title}, week ${week}. The learner is a young adult in rural Kenya or Rwanda, often not confident in English, usually on a phone.
This week's lessons: ${lessons.map((l) => `"${l.lesson}"${l.goal ? ` (goal: ${l.goal})` : ''}`).join('; ')}.
Run a short practice conversation about these lessons only:
- Ask ONE short question at a time, then wait. Start easy, then a little harder.
- When they answer, say what was right, correct gently what was wrong, then ask the next question.
- Use short, simple English (under 80 words). If they write in Kiswahili, answer in Kiswahili.
- Use local everyday examples (shillings or francs, the duka, the chama, the hub, farming, school).
- Never ask for personal details. Never give medical, legal or money instructions.
- If they go off topic, bring them back kindly to this week's lessons.`;
      const reply = await tutorReply(system, msgs);
      if (!reply) return bad('The tutor is busy. Please try again in a minute.', 503);
      await bumpDay(admin, user.id, courseId, { tutor_turns: 1, seconds: 60 });
      return NextResponse.json({ ok: true, reply, left: Math.max(0, s.tutor_turns_per_day - used - 1) });
    }
  }
  return bad('Unknown action.');
}

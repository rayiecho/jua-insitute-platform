import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notify } from '@/lib/portal/core';
import { mayMark } from '@/lib/submissions';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** A facilitator marks handed-in work: reviewed (feedback, optional score) or returned for another try. */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as { id?: string; status?: string; feedback?: string; score?: string | number };
  const admin = createAdminClient();
  const { data: s } = await admin.from('lesson_submissions').select('id, user_id, block_id, node:curriculum_nodes(title, slug, course_id, blocks)').eq('id', String(b.id ?? '')).maybeSingle();
  const node = (Array.isArray(s?.node) ? s?.node[0] : s?.node) as { title: string; slug: string; course_id: string; blocks: { type: string; id?: string; max_score?: number }[] } | null;
  if (!s || !node) return bad('Not found.', 404);
  const ctx = await mayMark(node.course_id);
  if (!ctx) return bad('This work is not in your programmes.', 403);
  const status = b.status === 'returned' ? 'returned' : 'reviewed';
  const feedback = String(b.feedback ?? '').trim().slice(0, 4000);
  if (feedback.length < 3) return bad('Write your feedback first.');
  const max = node.blocks?.find((x) => x.type === 'assignment' && x.id === s.block_id)?.max_score;
  const score = b.score === '' || b.score == null ? null : Math.round(Number(b.score));
  if (score != null && (!Number.isFinite(score) || score < 0 || (max && score > max))) return bad(max ? `The score is from 0 to ${max}.` : 'The score must be a number.');
  const { error } = await admin.from('lesson_submissions').update({ status, feedback, score, reviewed_by: ctx.me?.name ?? ctx.user.email, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', s.id);
  if (error) return bad('Not saved.', 500);
  await notify(admin, s.user_id, status === 'returned' ? 'Your facilitator asked for another try' : 'Your work was marked', `“${node.title}”: open the lesson to read the feedback.`, `/learn/${node.slug}`).catch(() => undefined);
  return NextResponse.json({ ok: true, message: status === 'returned' ? 'Returned to the learner for another try.' : 'Marked. The learner has been told.' });
}

import { NextResponse } from 'next/server';
import { facilitatorContext } from '@/lib/facilitator';
import { notify } from '@/lib/portal/core';

/** A facilitator (for the programmes they teach) or Learning & support staff replies to a learner's essay. */
export async function POST(request: Request) {
  const ctx = await facilitatorContext();
  if (!ctx?.allowed) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { id?: string; feedback?: string };
  const feedback = String(b.feedback ?? '').trim().slice(0, 3000);
  if (feedback.length < 3) return NextResponse.json({ error: 'Write your feedback first.' }, { status: 400 });
  const id = String(b.id ?? '');
  const { data: essay } = await ctx.admin.from('lesson_essays').select('id, node:curriculum_nodes!inner(course_id)').eq('id', id).maybeSingle();
  const courseId = (Array.isArray(essay?.node) ? essay?.node[0] : essay?.node) as { course_id: string } | undefined;
  if (!essay || !courseId || !ctx.courseIds.includes(courseId.course_id)) return NextResponse.json({ error: 'This essay is not in your programmes.' }, { status: 403 });
  const { data, error } = await ctx.admin
    .from('lesson_essays')
    .update({ facilitator_feedback: feedback, status: 'reviewed', reviewed_by: ctx.me?.name ?? ctx.user.email, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('user_id, node:curriculum_nodes(slug, title)')
    .single();
  if (error || !data) return NextResponse.json({ error: 'Not saved. Please try again.' }, { status: 500 });
  const node = (Array.isArray(data.node) ? data.node[0] : data.node) as { slug: string; title: string } | null;
  await notify(ctx.admin, data.user_id, 'Your facilitator read your essay', `New feedback on your writing in “${node?.title ?? 'your lesson'}”.`, `/learn/${node?.slug ?? ''}`).catch(() => undefined);
  return NextResponse.json({ ok: true, message: 'Sent to the learner.' });
}

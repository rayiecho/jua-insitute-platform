import { NextResponse } from 'next/server';
import { notesViewer } from '@/lib/notes';
import { notify } from '@/lib/portal/core';

/** A facilitator (or staff) replies to a learner's essay. */
export async function POST(request: Request) {
  const v = await notesViewer();
  if (!v?.staff) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { id?: string; feedback?: string };
  const feedback = String(b.feedback ?? '').trim().slice(0, 3000);
  if (feedback.length < 3) return NextResponse.json({ error: 'Write your feedback first.' }, { status: 400 });
  const { data, error } = await v.admin
    .from('lesson_essays')
    .update({ facilitator_feedback: feedback, status: 'reviewed', reviewed_by: v.fac?.name ?? v.user.email, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', String(b.id ?? ''))
    .select('user_id, node:curriculum_nodes(slug, title)')
    .single();
  if (error || !data) return NextResponse.json({ error: error?.message ?? 'Not found.' }, { status: 500 });
  const node = (Array.isArray(data.node) ? data.node[0] : data.node) as { slug: string; title: string } | null;
  await notify(v.admin, data.user_id, 'Your facilitator read your essay', `New feedback on your writing in “${node?.title ?? 'your lesson'}”.`, `/learn/${node?.slug ?? ''}`).catch(() => undefined);
  return NextResponse.json({ ok: true, message: 'Sent to the learner.' });
}

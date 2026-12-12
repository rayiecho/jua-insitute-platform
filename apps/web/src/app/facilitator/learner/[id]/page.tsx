import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NotesTimeline } from '@/components/portal/NotesTimeline';
import { learnerNotes } from '@/lib/notes';
import { courseRecords, fullName, longDate } from '@/lib/portal/core';
import { ago, facilitatorContext, learnerProgress, maySeeLearner } from '@/lib/facilitator';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Learner · Jua Institute', robots: { index: false } };

/** One learner: progress in my programmes, their essays, and the notes from class, the AI tutor and office hours. */
export default async function LearnerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = (await facilitatorContext())!;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await maySeeLearner(ctx, id))) notFound();
  const { admin } = ctx;
  const [{ data: who }, records, notes, { data: essays }, p] = await Promise.all([
    admin.from('platform_users').select('first_name, last_name, email').eq('id', id).maybeSingle(),
    courseRecords(admin, id),
    learnerNotes(admin, id, 20),
    admin.from('lesson_essays').select('id, words, status, created_at, ai_feedback, node:curriculum_nodes!inner(title, course_id)').eq('user_id', id).order('created_at', { ascending: false }).limit(20),
    learnerProgress(admin, [id], ctx.courseIds),
  ]);
  if (!who) notFound();
  const mine = records.filter((r) => ctx.seeAll || ctx.courseIds.includes(r.courseId));
  const myEssays = (essays ?? []).filter((e) => ctx.seeAll || ctx.courseIds.includes((e.node as unknown as { course_id: string }).course_id));
  return (
    <div>
      <Link href="/facilitator/learners" className="text-sm font-semibold text-tan hover:text-ink">
        ← My learners
      </Link>
      <div className="mt-2 flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl font-semibold text-ink">{fullName(who) || 'Learner'}</h1>
          <p className="text-ink/60">
            {who.email} · last lesson {ago(p.last.get(id)).toLowerCase()} · {p.week.get(id) ?? 0} lessons this week
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {mine.map((r) => (
          <div key={r.courseId} className="rounded-3xl border border-border bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-ink">{r.title}</p>
              <span className="text-sm font-semibold text-tan">{r.certificateId ? 'Certificate ✓' : `${r.pct}%`}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div className="h-full bg-gold" style={{ width: `${r.pct}%` }} />
            </div>
            <div className="mt-3 flex gap-1" aria-label="Weeks">
              {r.weeks.map((w) => (
                <span key={w.id} title={`${w.label}: ${w.done} of ${w.total}`} className={`h-2 flex-1 rounded-full ${w.total && w.done >= w.total ? 'bg-gold' : w.done ? 'bg-gold/40' : 'bg-border'}`} />
              ))}
            </div>
            {!!r.quizzes.length && (
              <p className="mt-3 text-xs text-ink/55">
                Quizzes: {r.quizzes.map((q) => `${q.title} ${q.best}/${q.total}`).join(' · ')}
              </p>
            )}
            {r.startScore && <p className="mt-1 text-xs text-ink/55">Starting test: {r.startScore}{r.finalScore ? ` · Final test: ${r.finalScore}` : ''}</p>}
          </div>
        ))}
        {!mine.length && <p className="text-ink/60">Not in any of your programmes (they booked you).</p>}
      </div>
      {!!myEssays.length && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">Essays</h2>
          <ul className="mt-3 space-y-2">
            {myEssays.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm">
                <span className="min-w-0 flex-1 font-semibold text-ink">{(e.node as unknown as { title: string }).title}</span>
                <span className="text-ink/55">{e.words} words · {longDate(e.created_at)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.status === 'submitted' ? 'bg-gold/20 text-[#8a4f12]' : 'bg-emerald-50 text-emerald-700'}`}>{e.status === 'submitted' ? 'To read' : 'Replied'}</span>
              </li>
            ))}
          </ul>
          <Link href="/facilitator/essays" className="mt-2 inline-block text-sm font-semibold text-tan hover:text-ink">
            Open marking →
          </Link>
        </section>
      )}
      <section className="mt-8">
        <h2 className="mb-1 font-serif text-xl font-semibold text-ink">Notes</h2>
        <p className="mb-4 text-sm text-ink/60">Read the latest before you meet: what the AI tutor covered, where they struggled, and what was agreed in class and office hours.</p>
        <NotesTimeline {...notes} empty="No notes for this learner yet." />
      </section>
    </div>
  );
}

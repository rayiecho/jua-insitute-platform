import Link from 'next/link';
import { ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { facilitatorContext } from '@/lib/facilitator';
import { fullName, longDate, one } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: "Learners' essays · Jua Institute", robots: { index: false } };

type Row = { id: string; text: string; words: number; ai_feedback: { strengths?: string[]; improve?: string[]; score?: number } | null; status: string; facilitator_feedback: string | null; created_at: string; block_index: number; learner: unknown; node: unknown };

/** Facilitators read learners' essays (with the AI tutor's feedback) and reply. */
export default async function EssaysPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const ctx = (await facilitatorContext())!;
  const show = (await searchParams).show === 'reviewed' ? 'reviewed' : 'submitted';
  // Only essays from the programmes this facilitator teaches.
  const { data, error } = await ctx.admin
    .from('lesson_essays')
    .select('id, text, words, ai_feedback, status, facilitator_feedback, created_at, block_index, learner:platform_users(first_name, last_name), node:curriculum_nodes!inner(title, blocks, course_id, course:courses(title))')
    .eq('status', show)
    .in('node.course_id', ctx.courseIds.length ? ctx.courseIds : ['00000000-0000-0000-0000-000000000000'])
    .order('created_at', { ascending: show === 'submitted' })
    .limit(60);
  const rows = (data ?? []) as Row[];
  return (
    <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Marking</h1>
        <div className="mt-4 flex flex-wrap gap-2 border-b border-border pb-4">
          <span className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">Essays</span>
          <Link href="/facilitator/assignments" className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink/70 ring-1 ring-border">
            Assignments
          </Link>
        </div>
        <p className="mt-1 text-ink/60">Written answers from lessons in your programmes, with the AI tutor’s feedback. Read them and add a line of your own.</p>
        <div className="mt-4 flex gap-2">
          {(['submitted', 'reviewed'] as const).map((s) => (
            <Link key={s} href={`/facilitator/essays?show=${s}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === s ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
              {s === 'submitted' ? 'To read' : 'Replied'}
            </Link>
          ))}
        </div>
        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">Essays are not set up yet (database file 0031).</p>}
        <div className="mt-6 space-y-5">
          {rows.map((r) => {
            const node = one(r.node as { title: string; blocks: { type: string; prompt?: string }[]; course: unknown }) ?? null;
            const course = one(node?.course as { title: string } | { title: string }[] | null);
            const prompt = node?.blocks?.[r.block_index]?.prompt;
            return (
              <article key={r.id} className="rounded-3xl border border-border bg-white p-6">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">
                  {course?.title} · {node?.title}
                </p>
                <p className="mt-1 font-semibold text-ink">
                  {fullName(one(r.learner as { first_name: string; last_name: string }) ?? {}) || 'A learner'} · {longDate(r.created_at)} · {r.words} words
                </p>
                {prompt && <p className="mt-2 text-sm italic text-ink/60">{prompt}</p>}
                <p className="mt-3 whitespace-pre-line text-ink/90">{r.text}</p>
                {r.ai_feedback && (
                  <div className="mt-3 rounded-2xl bg-card p-3 text-sm text-ink/80">
                    <b>AI tutor{r.ai_feedback.score ? ` (${r.ai_feedback.score}/5)` : ''}:</b> {[...(r.ai_feedback.strengths ?? []).map((x) => `✓ ${x}`), ...(r.ai_feedback.improve ?? []).map((x) => `→ ${x}`)].join(' ')}
                  </div>
                )}
                <ActionForm url="/api/essays" action="review" extra={{ id: r.id }} submit={r.facilitator_feedback ? 'Update reply' : 'Send to the learner'} keep className="mt-4 space-y-2">
                  <textarea name="feedback" defaultValue={r.facilitator_feedback ?? ''} rows={3} placeholder="Your feedback, kind and specific" className={field} />
                </ActionForm>
              </article>
            );
          })}
          {!rows.length && !error && <p className="text-ink/60">{show === 'submitted' ? 'Nothing waiting. Well done!' : 'No replies yet.'}</p>}
        </div>
    </div>
  );
}

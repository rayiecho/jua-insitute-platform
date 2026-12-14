import Link from 'next/link';
import { ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { facilitatorContext } from '@/lib/facilitator';
import { fullName, longDate, one } from '@/lib/portal/core';
import type { Block } from '@/lib/learn/blocks';
import { FIELD_SEP, fieldOfFile } from '@/lib/submissions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Marking: assignments · Jua Institute', robots: { index: false } };

type Row = { id: string; user_id: string; node_id: string; block_id: string; text: string | null; link: string | null; file_name: string | null; file_size: number | null; status: string; submitted_at: string | null; score: number | null; feedback: string | null; reviewed_by: string | null; learner: unknown; node: unknown };
const SHOW: [string, string][] = [
  ['submitted', 'To mark'],
  ['returned', 'Sent back'],
  ['reviewed', 'Marked'],
];

/** Facilitators mark the assignments handed in from lessons in their programmes. */
export default async function AssignmentsMarking({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const ctx = (await facilitatorContext())!;
  const asked = (await searchParams).show;
  const show = SHOW.some(([k]) => k === asked) ? asked! : 'submitted';
  const { data, error } = await ctx.admin
    .from('lesson_submissions')
    .select('id, user_id, node_id, block_id, text, link, file_name, file_size, status, submitted_at, score, feedback, reviewed_by, learner:platform_users(first_name, last_name), node:curriculum_nodes!inner(title, slug, blocks, course_id, course:courses(title))')
    .eq('status', show)
    .in('node.course_id', ctx.courseIds.length ? ctx.courseIds : ['00000000-0000-0000-0000-000000000000'])
    .order('submitted_at', { ascending: show === 'submitted' })
    .limit(60);
  const rows = (data ?? []) as Row[];
  // Capstone files: each is its own row (block_id "<block>--<field>--<n>"), shown with its capstone.
  const { data: parts } = rows.length
    ? await ctx.admin.from('lesson_submissions').select('id, user_id, node_id, block_id, file_name').in('node_id', [...new Set(rows.map((r) => r.node_id))]).in('user_id', [...new Set(rows.map((r) => r.user_id))]).like('block_id', `%${FIELD_SEP}%`).not('file_key', 'is', null)
    : { data: [] };
  return (
    <div className="max-w-4xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Marking</h1>
      <div className="mt-4 flex flex-wrap gap-2 border-b border-border pb-4">
        <Link href="/facilitator/essays" className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink/70 ring-1 ring-border">
          Essays
        </Link>
        <span className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">Assignments</span>
      </div>
      <div className="mt-4 flex gap-2">
        {SHOW.map(([k, l]) => (
          <Link key={k} href={`/facilitator/assignments?show=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === k ? 'bg-gold text-ink' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {l}
          </Link>
        ))}
      </div>
      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">Assignments are not set up yet (database file 0035).</p>}
      <div className="mt-6 space-y-5">
        {rows.map((r) => {
          const node = one(r.node as { title: string; slug: string; blocks: Block[]; course: unknown }) ?? null;
          const course = one(node?.course as { title: string } | null);
          const a = node?.blocks?.find((b) => b.type === 'assignment' && b.id === r.block_id) as Extract<Block, { type: 'assignment' }> | undefined;
          return (
            <article key={r.id} className="rounded-3xl border border-border bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">
                {course?.title} · {node?.title}
              </p>
              <p className="mt-1 font-serif text-lg font-semibold text-ink">{a?.title || 'Assignment'}</p>
              <p className="text-sm text-ink/60">
                {fullName(one(r.learner as { first_name: string; last_name: string }) ?? {}) || 'A learner'}
                {r.submitted_at ? ` · handed in ${longDate(r.submitted_at)}` : ''}
                {a?.max_score ? ` · out of ${a.max_score}` : ''}
              </p>
              {a?.instructions && (
                <details className="mt-2 text-sm text-ink/60">
                  <summary className="cursor-pointer">The instructions</summary>
                  <p className="mt-1 whitespace-pre-line">{a.instructions}</p>
                </details>
              )}
              {r.text && <p className="mt-3 whitespace-pre-line rounded-2xl bg-card p-4 text-ink/90">{r.text}</p>}
              {(parts ?? [])
                .filter((x) => x.user_id === r.user_id && x.node_id === r.node_id && String(x.block_id).startsWith(`${r.block_id}${FIELD_SEP}`))
                .map((x) => {
                  const f = a?.fields?.find((y) => y.id === fieldOfFile(String(x.block_id)));
                  return (
                    <a key={x.id} href={`/api/lesson-submission/file?id=${x.id}`} target="_blank" rel="noreferrer" className="mr-2 mt-2 inline-flex rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
                      {f ? `${f.label.slice(0, 40)}: ` : ''}
                      {x.file_name}
                    </a>
                  );
                })}
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {r.file_name && (
                  <a href={`/api/lesson-submission/file?id=${r.id}`} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-4 py-1.5 font-semibold text-white">
                    Open file: {r.file_name}
                  </a>
                )}
                {r.link && (
                  <a href={r.link} target="_blank" rel="noreferrer nofollow" className="rounded-full bg-white px-4 py-1.5 font-semibold text-ink ring-1 ring-border">
                    Open their link ↗
                  </a>
                )}
              </div>
              {r.reviewed_by && <p className="mt-3 text-xs text-ink/50">Last marked by {r.reviewed_by}</p>}
              <ActionForm url="/api/lesson-submission/review" action="review" extra={{ id: r.id }} submit="Send to the learner" keep className="mt-4 space-y-3">
                <textarea name="feedback" defaultValue={r.feedback ?? ''} rows={4} placeholder="Your feedback: what is good, and one or two things to improve" className={field} />
                <div className="flex flex-wrap items-center gap-3">
                  <select name="status" defaultValue={r.status === 'returned' ? 'returned' : 'reviewed'} className={`${field} w-auto`}>
                    <option value="reviewed">Marked: done</option>
                    <option value="returned">Send back for another try</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-ink/70">
                    Score
                    <input name="score" type="number" min={0} max={a?.max_score} defaultValue={r.score ?? ''} placeholder={a?.max_score ? `of ${a.max_score}` : 'optional'} className={`${field} w-28`} />
                  </label>
                </div>
              </ActionForm>
            </article>
          );
        })}
        {!rows.length && !error && <p className="text-ink/60">{show === 'submitted' ? 'Nothing to mark. Well done!' : 'Nothing here yet.'}</p>}
      </div>
    </div>
  );
}

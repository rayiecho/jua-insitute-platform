import Link from 'next/link';
import { STANDARD, lessonChecks, lessonScore, scoreTone, type QualityNode } from '@/lib/quality';
import { notFound } from 'next/navigation';
import { Badge, PageHeader } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { StudioMoveTo } from '@/components/admin/studio/StudioBits';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
const TONE = { live: 'green', reviewed: 'green', draft: 'amber' } as const;

/** One programme in the studio: its weeks and lessons, in order. */
export default async function StudioCourse({ params }: { params: Promise<{ courseId: string }> }) {
  await assertAdminPage('content');
  const { courseId } = await params;
  const admin = createAdminClient();
  const [{ data: course }, { data: weeks }, { data: nodes, error: nodesError }] = await Promise.all([
    admin.from('courses').select('id, title, slug, status').eq('id', courseId).maybeSingle(),
    admin.from('course_weeks').select('id, week_number, title, summary').eq('course_id', courseId).order('week_number'),
    admin.from('curriculum_nodes').select('id, title, slug, goal, duration_min, video_url, lesson_type, week_id, sequence_order, content_status, studio_edited_at, blocks').eq('course_id', courseId).not('week_id', 'is', null).order('sequence_order').order('created_at'),
  ]);
  if (!course) notFound();
  if (nodesError)
    return (
      <div className="w-full max-w-3xl">
        <PageHeader title={course.title} />
        <p className="rounded-2xl bg-gold/15 p-5 text-ink">The studio is not set up yet: run migration 0031_learning_app.sql in Supabase, then reload this page.</p>
      </div>
    );
  const weekList = (weeks ?? []).map((w) => ({ id: w.id, label: `Week ${w.week_number}: ${w.title}` }));
  return (
    <div className="w-full max-w-5xl">
      <Link href="/admin/studio" className="text-sm font-semibold text-tan hover:text-ink">
        ← Content studio
      </Link>
      <PageHeader title={course.title} description="Open a lesson to edit it. Drafts are seen only by staff; publish a lesson in its editor." />
      {(() => {
        const live = (nodes ?? []).filter((n) => n.content_status !== 'draft');
        const scores = live.map((n) => lessonScore(lessonChecks(n as QualityNode)));
        const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
        return live.length ? (
          <p className="mb-5 rounded-2xl bg-white px-4 py-3 text-sm text-ink/75 ring-1 ring-border">
            <b className="text-ink">Quality:</b> average <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${scoreTone(avg)}`}>{avg}</span> · {scores.filter((x) => x >= STANDARD).length} of {live.length} published lessons meet the standard ({STANDARD}+). Hover a score to see what is missing; open the lesson for the full checklist.
          </p>
        ) : null;
      })()}
      <div className="space-y-5">
        {(weeks ?? []).map((w) => {
          const ls = (nodes ?? []).filter((n) => n.week_id === w.id);
          return (
            <section key={w.id} className="overflow-hidden rounded-3xl border border-border bg-white">
              <div className="flex flex-wrap items-start gap-3 border-b border-border bg-card/60 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Week {w.week_number}</p>
                  <ActionForm url="/api/admin/studio" action="rename_week" extra={{ week_id: w.id }} submit="Save" keep className="mt-1 flex flex-wrap items-center gap-2">
                    <input name="title" defaultValue={w.title} aria-label="Week title" className={`${field} max-w-sm py-1.5 font-serif text-lg font-semibold`} />
                    <input name="summary" defaultValue={w.summary ?? ''} aria-label="Week summary" placeholder="One-line summary" className={`${field} max-w-md py-1.5 text-sm`} />
                  </ActionForm>
                </div>
                {!ls.length && <ActionButton url="/api/admin/studio" action="delete_week" extra={{ week_id: w.id }} label="Remove week" ask="Remove this empty week?" />}
              </div>
              <ul className="divide-y divide-border">
                {ls.map((n, i) => (
                  <li key={n.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="w-6 text-right font-mono text-sm text-ink/40">{i + 1}</span>
                    <Link href={`/admin/studio/lesson/${n.id}`} className="min-w-[12rem] flex-1 font-semibold text-ink hover:text-tan">
                      {n.title}
                    </Link>
                    {(() => {
                      const checks = lessonChecks(n as QualityNode);
                      const sc = lessonScore(checks);
                      const missing = checks.filter((c) => !c.ok).map((c) => c.label);
                      return (
                        <span title={missing.length ? `Missing: ${missing.join(', ')}` : 'Meets the Jua standard'} className={`rounded-full px-2 py-0.5 text-xs font-bold ${scoreTone(sc)}`}>
                          {sc}
                        </span>
                      );
                    })()}
                    <span className="text-xs text-ink/45">{((n.blocks as unknown[]) ?? []).length} blocks</span>
                    <Badge tone={TONE[n.content_status as keyof typeof TONE] ?? 'neutral'}>{n.content_status}</Badge>
                    {n.studio_edited_at && <Badge tone="dark">studio</Badge>}
                    <ActionButton url="/api/admin/studio" action="move_lesson" extra={{ id: n.id, dir: 'up' }} label="↑" />
                    <ActionButton url="/api/admin/studio" action="move_lesson" extra={{ id: n.id, dir: 'down' }} label="↓" />
                    <StudioMoveTo id={n.id} weeks={weekList.filter((x) => x.id !== w.id)} />
                    <a href={`/learn/${n.slug}`} target="_blank" className="text-sm font-semibold text-tan">
                      Preview ↗
                    </a>
                    <ActionButton url="/api/admin/studio" action="archive_lesson" extra={{ id: n.id }} label="Archive" ask="Archive this lesson? Learners stop seeing it; its history is kept." />
                  </li>
                ))}
                {!ls.length && <li className="px-5 py-4 text-sm text-ink/55">No lessons yet.</li>}
              </ul>
              <ActionForm url="/api/admin/studio" action="add_lesson" extra={{ week_id: w.id }} submit="+ Add lesson" className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3">
                <input name="title" required placeholder="New lesson title" aria-label="New lesson title" className={`${field} max-w-md py-1.5`} />
              </ActionForm>
            </section>
          );
        })}
        <ActionForm url="/api/admin/studio" action="add_week" extra={{ course_id: course.id }} submit="+ Add week" className="flex flex-wrap items-center gap-2 rounded-3xl border border-dashed border-border bg-white p-5">
          <input name="title" required placeholder="New week title" aria-label="New week title" className={`${field} max-w-sm py-1.5`} />
          <input name="summary" placeholder="One-line summary" aria-label="New week summary" className={`${field} max-w-md py-1.5`} />
        </ActionForm>
      </div>
    </div>
  );
}

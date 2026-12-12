import Link from 'next/link';
import { ClassNotesRecorder } from '@/components/portal/ClassNotesRecorder';
import { AI_WRITTEN, ReportBody } from '@/components/portal/ReportBody';
import { ActionButton } from '@/components/portal/ui';
import { type Report } from '@/lib/notes';
import { facilitatorContext } from '@/lib/facilitator';
import { one } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Class notes · Jua Institute', robots: { index: false } };

const STATUS: Record<string, string> = { recording: 'Taking notes', making: 'Being written', ready: 'Shared with learners', failed: 'Not written' };

/** Facilitators: notes of the weekly Google Meet class, for learners and the AI tutor. */
export default async function ClassNotesPage() {
  const ctx = (await facilitatorContext())!;
  const courses = ctx.courses;
  const { data: notes } = ctx.courseIds.length
    ? await ctx.admin.from('class_notes').select('id, title, held_at, status, source, report, course:courses(title), facilitator:facilitators(name)').in('course_id', ctx.courseIds).order('held_at', { ascending: false }).limit(40)
    : { data: [] };
  return (
    <div className="max-w-4xl space-y-8">
      <Link href="/facilitator/classes" className="text-sm font-semibold text-tan hover:text-ink">
        &larr; Classes
      </Link>
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ink">Class notes</h1>
          <p className="mt-1 text-ink/65">
            Teach your weekly class on Google Meet as usual. Jua listens and writes notes for every learner in the course, including those who missed it. The AI tutor reads them before each
            learner&apos;s next session, so it carries on from what you taught. Only the words are kept, never the sound.
          </p>
        </div>
        <section className="rounded-3xl border border-gold bg-white p-6">
          <h2 className="mb-4 font-serif text-xl font-semibold text-ink">New class</h2>
          {courses.length ? <ClassNotesRecorder courses={courses} /> : <p className="text-sm text-ink/60">Jua has not assigned you a programme yet. Class notes are written for the learners of a programme.</p>}
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold text-ink">Recent classes</h2>
          {!notes?.length && <p className="mt-3 text-sm text-ink/55">No class notes yet.</p>}
          <ul className="mt-3 space-y-3">
            {(notes ?? []).map((n) => (
              <li key={n.id}>
                <details className="rounded-2xl border border-border bg-white p-5">
                  <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                    <span className="min-w-0 flex-1 font-semibold text-ink">{n.title}</span>
                    <span className="text-sm text-ink/55">
                      {one(n.course as { title: string } | { title: string }[] | null)?.title} · {new Date(n.held_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })}
                    </span>
                    <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${n.status === 'ready' ? 'bg-emerald-50 text-emerald-800' : 'bg-gold/25 text-ink'}`}>{STATUS[n.status] ?? n.status}</span>
                  </summary>
                  <p className="mt-1 text-sm text-ink/55">{one(n.facilitator as { name: string } | { name: string }[] | null)?.name ?? ''}</p>
                  {n.report ? (
                    <div className="mt-4">
                      <ReportBody r={n.report as Report} />
                      <p className="mt-4 text-xs text-ink/50">{AI_WRITTEN}</p>
                    </div>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-4">
                    {n.status !== 'ready' && n.source === 'recording' && <ActionButton url="/api/class-notes" action="finish" extra={{ id: n.id }} label="Write the notes now" className="text-sm font-semibold text-tan" />}
                    <ActionButton url="/api/class-notes" action="delete" extra={{ id: n.id }} label="Delete" ask="Delete these class notes? Learners will no longer see them." className="text-sm font-semibold text-red-700" />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
    </div>
  );
}

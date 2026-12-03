import Link from 'next/link';
import { courseRecords, portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

export default async function ProgressPage() {
  const { admin, learner } = await portalLearner('/dashboard/progress');
  const records = await courseRecords(admin, learner.id);
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">My progress</h1>
      <p className="mt-1 text-ink/60">How far you are in each course, week by week, and your best score on every quiz.</p>
      {!records.length && <p className="mt-8 text-ink/60">Join a course to see your progress here.</p>}
      <div className="mt-8 space-y-6">
        {records.map((r) => (
          <section key={r.courseId} className="rounded-3xl border border-border bg-white p-6">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold text-ink">{r.title}</h2>
              <Link href={`/document/transcript/${r.courseId}`} className="text-sm font-semibold text-tan hover:text-ink">
                Transcript →
              </Link>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-border">
                <div className="h-full bg-gold" style={{ width: `${r.pct}%` }} />
              </div>
              <b className="text-ink">{r.pct}%</b>
            </div>
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink/70">
              <span>
                Lessons {r.done}/{r.total}
              </span>
              <span>Quiz average {r.average != null ? `${r.average}%` : '—'}</span>
              {r.startScore && <span>Starting test {r.startScore}</span>}
              {r.finalScore && <span>Final test {r.finalScore}</span>}
              {r.certificateId && <span className="font-semibold text-emerald-700">Certificate earned</span>}
            </p>
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <ul className="space-y-2.5">
                {r.weeks.map((w) => (
                  <li key={w.id} className="text-sm">
                    <span className="flex justify-between gap-3 text-ink/80">
                      {w.label}
                      <span className="text-ink/50">
                        {w.done}/{w.total}
                      </span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-border">
                      <span className="block h-full bg-amber" style={{ width: `${(w.done / w.total) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <ul className="max-h-80 space-y-1.5 overflow-y-auto text-sm">
                {r.quizzes.map((q) => (
                  <li key={q.title} className="flex items-center justify-between gap-3 rounded-lg bg-card px-3 py-2">
                    <span className="text-ink/80">{q.title}</span>
                    <b className={q.best / q.total >= 0.7 ? 'text-emerald-700' : 'text-red-700'}>
                      {q.best}/{q.total}
                    </b>
                  </li>
                ))}
                {!r.quizzes.length && <li className="text-ink/50">Your quiz scores will appear here.</li>}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

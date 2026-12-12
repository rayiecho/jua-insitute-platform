import Link from 'next/link';
import { facilitatorContext } from '@/lib/facilitator';
import { one } from '@/lib/portal/core';
import { btn } from '@/components/portal/styles';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Classes · Jua Institute', robots: { index: false } };

const at = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

/** Classes: group classes coming up in my programmes, and the notes from each weekly class. */
export default async function ClassesPage() {
  const ctx = (await facilitatorContext())!;
  const { admin, courseIds } = ctx;
  const since = new Date(new Date().getTime() - 2 * 3_600_000).toISOString();
  const [{ data: sessions }, { data: notes }] = courseIds.length
    ? await Promise.all([
        admin.from('class_sessions').select('id, scheduled_start, duration_minutes, course:courses(title), seats:class_session_enrollments(count)').in('course_id', courseIds).eq('status', 'scheduled').gte('scheduled_start', since).order('scheduled_start').limit(30),
        admin.from('class_notes').select('id, title, held_at, status, course:courses(title)').in('course_id', courseIds).order('held_at', { ascending: false }).limit(6),
      ])
    : [{ data: [] }, { data: [] }];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Classes & notes</h1>
        <p className="mt-1 text-ink/60">Kenya time. Group classes in your programmes, and the notes Jua writes from your weekly class.</p>
      </div>
      <section className="flex flex-wrap items-center gap-4 rounded-3xl border border-gold bg-white p-6">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold text-ink">Class notes for your Google Meet class</h2>
          <p className="mt-1 text-sm text-ink/65">Jua listens to your weekly class and writes notes for every learner in the programme. The AI tutor reads them too, so it carries on from what you taught.</p>
        </div>
        <Link href="/facilitator/class-notes" className={btn}>
          Record or open class notes
        </Link>
      </section>
      <section>
        <h2 className="font-serif text-xl font-semibold text-ink">Group classes coming up</h2>
        <ul className="mt-3 space-y-2">
          {(sessions ?? []).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-l-4 border-gold bg-white px-4 py-3 text-sm">
              <b className="text-ink">{at(s.scheduled_start)}</b>
              <span className="min-w-0 flex-1 text-ink/70">
                {one(s.course as unknown as { title: string } | null)?.title} · {s.duration_minutes} min
              </span>
              <span className="text-ink/55">{(one(s.seats as unknown as { count: number }[] | null) as { count: number } | null)?.count ?? 0} learners</span>
            </li>
          ))}
          {!sessions?.length && <li className="text-sm text-ink/55">No group classes scheduled. Jua staff schedule them in Live learning.</li>}
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-xl font-semibold text-ink">Latest class notes</h2>
        <ul className="mt-3 space-y-2">
          {(notes ?? []).map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 font-semibold text-ink">{n.title}</span>
              <span className="text-ink/55">
                {one(n.course as unknown as { title: string } | null)?.title} · {new Date(n.held_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })}
              </span>
            </li>
          ))}
          {!notes?.length && <li className="text-sm text-ink/55">No class notes yet.</li>}
        </ul>
      </section>
    </div>
  );
}

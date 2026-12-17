import Link from 'next/link';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { VoiceSample } from '@/components/tutor/VoiceSample';
import { one, portalLearner } from '@/lib/portal/core';
import Image from 'next/image';
import { TUTORS, tutorAvatar } from '@/lib/tutors/catalog';

export const dynamic = 'force-dynamic';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' });

/**
 * The learner's AI tutors (one per programme they take) and how live learning fits together:
 * the weekly class with their group, AI office hours, the monthly one-to-one and office hours
 * with a facilitator.
 */
export default async function MyTutorsPage() {
  const { admin, learner } = await portalLearner('/dashboard/tutors');
  const { data: enr } = await admin.from('enrollments').select('course:courses!inner(id, slug, title, status)').eq('user_id', learner.id).eq('course.status', 'live');
  const courses = (enr ?? []).map((e) => one(e.course as unknown as { id: string; slug: string; title: string } | { id: string; slug: string; title: string }[])).filter((c): c is { id: string; slug: string; title: string } => Boolean(c));
  const slugs = courses.map((c) => c.slug);
  const ids = courses.map((c) => c.id);
  const since = new Date(new Date().getTime() - 60 * 60_000).toISOString();
  const [{ data: tutors }, { data: groups }, { data: sessions }] = await Promise.all([
    slugs.length ? admin.from('programme_tutors').select('programme_slug, name, status').in('programme_slug', slugs) : Promise.resolve({ data: [] }),
    admin.from('cohort_group_members').select('group_id').eq('user_id', learner.id),
    ids.length ? admin.from('class_sessions').select('*').in('course_id', ids).eq('status', 'scheduled').gte('scheduled_start', since).order('scheduled_start').limit(80) : Promise.resolve({ data: [] }),
  ]);
  const myGroups = new Set((groups ?? []).map((g) => g.group_id as string));
  type S = { course_id: string; scheduled_start: string; group_id: string | null; session_kind?: string };
  const all = (sessions ?? []) as S[];
  const nextClass = (courseId: string) => all.find((s) => s.course_id === courseId && s.session_kind !== 'office_hours' && s.group_id && myGroups.has(s.group_id));
  const nextOffice = (courseId: string) => all.find((s) => s.course_id === courseId && s.session_kind === 'office_hours');

  const cards = courses.map((c) => {
    const seed = TUTORS.find((t) => t.slug === c.slug);
    const row = (tutors ?? []).find((t) => t.programme_slug === c.slug);
    const ready = Boolean(row && ['certified', 'live'].includes(row.status as string));
    return { course: c, seed, name: (row?.name as string | undefined) ?? seed?.name, ready, cls: nextClass(c.id), office: nextOffice(c.id) };
  });

  const tiles: { title: string; what: string; href: string; cta: string }[] = [
    { title: 'Weekly class', what: '45 minutes with your group, taught by your programme’s AI tutor. Everyone is muted: raise your hand to speak, and the tutor gives you the floor.', href: '/dashboard/live', cta: 'See my classes' },
    { title: 'AI office hours', what: '30 minutes for your questions, twice a week, up to 10 learners. Book a seat and bring what you are stuck on.', href: '/dashboard/live', cta: 'Book a seat' },
    { title: 'One-to-one with the AI tutor', what: '20 minutes a month, just you and the tutor, at a time you book.', href: '/dashboard/tutor', cta: 'Book my session' },
    { title: 'Office hours with a person', what: '15 minutes a week with a Jua facilitator, when you need a human to help.', href: '/dashboard/bookings', cta: 'Book a facilitator' },
  ];

  return (
    <div className="max-w-6xl">
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <h1 className="font-serif text-3xl font-semibold text-ink">My tutors</h1>
      <p className="mt-1 text-ink/60">Each programme has its own AI tutor. Your tutor teaches your weekly class, runs office hours and remembers what your class found hard.</p>

      {cards.length ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {cards.map(({ course, seed, name, ready, cls, office }) => (
            <article key={course.id} className="flex flex-col rounded-3xl border border-border bg-white p-5">
              <div className="flex items-start gap-4">
                {tutorAvatar(name) ? (
                  <Image src={tutorAvatar(name)!} alt={`${name}, your AI tutor`} width={64} height={64} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold to-amber font-serif text-2xl font-semibold text-ink" aria-hidden>
                    {(name ?? '?').slice(0, 1)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-tan">{course.title}</p>
                  <h2 className="font-serif text-2xl font-semibold text-ink">{name ?? 'Your AI tutor'}</h2>
                  {seed?.meaning && <p className="text-xs text-ink/50">{seed.meaning}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${ready ? 'bg-emerald-50 text-emerald-800' : 'bg-amber/10 text-ink/70'}`}>{ready ? 'Ready to teach' : 'In training'}</span>
              </div>
              {seed?.personality && <p className="mt-3 text-sm leading-relaxed text-ink/70">{seed.personality}</p>}
              {!ready && <p className="mt-2 rounded-xl bg-card px-3 py-2 text-sm text-ink/70">{name ?? 'This tutor'} is still finishing training. Until then, your classes are taught by Jua&apos;s general AI tutor.</p>}
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3 border-t border-border pt-2">
                  <dt className="text-ink/55">Next class</dt>
                  <dd className="text-right font-semibold text-ink">{cls ? when(cls.scheduled_start) : 'Shown here once your class times are set'}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-border pt-2">
                  <dt className="text-ink/55">Next AI office hour</dt>
                  <dd className="text-right font-semibold text-ink">{office ? when(office.scheduled_start) : ready ? 'Coming soon' : 'When the tutor is ready'}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {seed?.sample && <VoiceSample src={seed.sample} name={name ?? 'the tutor'} />}
                <Link href="/dashboard/live" className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink hover:bg-amber hover:text-white">
                  Classes and office hours
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-border bg-card p-6 text-ink/70">
          Your tutors appear here when you join a programme.{' '}
          <Link href="/dashboard/courses" className="font-semibold text-tan">
            Open the course library
          </Link>
        </p>
      )}

      <h2 className="mt-12 font-serif text-2xl font-semibold text-ink">How live learning works</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.title} className="flex flex-col rounded-2xl border border-border bg-white p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-serif text-sm font-semibold text-gold">{i + 1}</span>
            <h3 className="mt-3 font-semibold text-ink">{t.title}</h3>
            <p className="mt-1 flex-1 text-sm leading-relaxed text-ink/65">{t.what}</p>
            <Link href={t.href} className="mt-4 text-sm font-semibold text-tan hover:underline">
              {t.cta} →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

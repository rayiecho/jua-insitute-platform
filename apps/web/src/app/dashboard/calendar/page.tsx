import { portalLearner, one } from '@/lib/portal/core';
import { cohortOf, weekStart } from '@/lib/cohort';
import { classEvents, learnerGroups } from '@/lib/groups';
import { COHORT } from '@/content/programme';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Calendar · Jua' };

type Item = { at: number; title: string; sub?: string; tone: 'cohort' | 'class' | 'office' | 'money' | 'tutor' };
const TONE: Record<Item['tone'], string> = { cohort: 'bg-ink text-gold', class: 'bg-gold text-ink', office: 'bg-emerald-600 text-white', money: 'bg-amber text-white', tutor: 'bg-card text-ink ring-1 ring-border' };
const ICON: Record<Item['tone'], string> = { cohort: '★', class: '👥', office: '🙋', money: '₭', tutor: '🎧' };
const DAY = 86_400_000;
const nairobi = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString('en-GB', { ...o, timeZone: 'Africa/Nairobi' });

/** Calendar: the cohort's dates, classes, office hours and payment dates, week by week. */
export default async function CalendarPage() {
  const { admin, learner } = await portalLearner('/dashboard/calendar');
  const place = await cohortOf(admin, learner.id);
  const { data: enr } = await admin.from('enrollments').select('course_id, course:courses(title)').eq('user_id', learner.id);
  const courseIds = (enr ?? []).map((e) => e.course_id as string);
  const now = new Date().getTime();
  const [{ data: bookings }, { data: classes }, { data: weeks }] = await Promise.all([
    admin.from('bookings').select('id, topic, starts_at, status, kind, facilitator:facilitators(name)').eq('user_id', learner.id).in('status', ['requested', 'approved']).gte('starts_at', new Date(now - 7 * DAY).toISOString()).order('starts_at').limit(40),
    courseIds.length ? admin.from('class_sessions').select('id, scheduled_start, duration_minutes, group_id, course:courses(title)').in('course_id', courseIds).eq('status', 'scheduled').gte('scheduled_start', new Date(now - DAY).toISOString()).order('scheduled_start').limit(40) : Promise.resolve({ data: [] }),
    courseIds.length ? admin.from('course_weeks').select('course_id, week_number, title').in('course_id', courseIds) : Promise.resolve({ data: [] }),
  ]);

  const items: Item[] = [];
  if (place) {
    const s = place.startsAt;
    items.push({ at: Date.parse('2027-01-25T09:00:00+03:00'), title: 'Orientation week begins', sub: `${COHORT.orientationLabel}`, tone: 'cohort' });
    for (let n = 1; n <= 12; n++) {
      const t = weekStart(s, n).getTime();
      const topics = n <= 8 ? ((weeks ?? []) as { course_id: string; week_number: number; title: string }[]).filter((w) => w.week_number === n).map((w) => `${one((enr ?? []).find((e) => e.course_id === w.course_id)?.course as unknown as { title: string } | null)?.title ?? ''}: ${w.title}`) : [];
      items.push({ at: t, title: n === 9 ? 'Week 9: the mission phase begins' : `Week ${n} opens`, sub: n <= 8 ? topics.join(' · ') || undefined : 'Build your mission with mentors and coaches', tone: 'cohort' });
    }
    // The one-on-one AI tutor time is monthly: it starts again on the 1st of each month of the cohort.
    for (const m of ['2027-02-01', '2027-03-01', '2027-04-01']) items.push({ at: Date.parse(`${m}T00:01:00+03:00`), title: 'Your 20 minutes of one-on-one coaching with the AI tutor start again', tone: 'tutor' });
    items.push({ at: weekStart(s, 13).getTime(), title: 'Graduation', sub: 'Present your working portfolio and receive your certificate', tone: 'cohort' });
    if (place.award === 'self' && place.payPlan === 'two') items.push({ at: Date.parse(COHORT.secondDueAt), title: 'Second instalment due: US$25', sub: 'Pay from Fees & access. 5 days of grace.', tone: 'money' });
  }
  for (const b of bookings ?? []) items.push({ at: Date.parse(b.starts_at), title: b.kind === 'ai' ? 'AI tutor session' : 'Office hour', sub: `${b.topic}${b.kind === 'ai' ? '' : ` · ${one(b.facilitator as unknown as { name: string } | null)?.name ?? ''}`} · ${b.status === 'approved' ? 'approved' : 'waiting for approval'}`, tone: 'office' });
  // The cohort's weekly classes (Admin -> Timetable & groups): the learner's own groups only.
  const myGroups = await learnerGroups(admin, learner.id);
  const { data: facs } = myGroups.length ? await admin.from('facilitators').select('id, name').in('id', myGroups.map((g) => g.facilitator_id).filter(Boolean) as string[]) : { data: [] };
  const titleOf = new Map((enr ?? []).map((e) => [e.course_id as string, one(e.course as unknown as { title: string } | null)?.title ?? '']));
  for (const ev of classEvents(myGroups))
    items.push({
      at: ev.at,
      title: ev.kind === 'human' ? 'Class with your facilitator' : 'Live class with the AI tutor',
      sub: `${titleOf.get(ev.courseId) ?? ''} · group ${ev.letter} · 45 min${ev.kind === 'human' ? ` · ${(facs ?? []).find((f) => f.id === ev.facilitatorId)?.name ?? ''}${ev.meetLink ? ` · ${ev.meetLink}` : ''}` : ' · in Live learning'}`,
      tone: 'class',
    });
  for (const c of ((classes ?? []) as { id: string; scheduled_start: string; duration_minutes: number; group_id: string | null; course: unknown }[]).filter((c) => !c.group_id)) items.push({ at: Date.parse(c.scheduled_start), title: 'Group class', sub: `${one(c.course as { title: string } | null)?.title ?? ''} · ${c.duration_minutes} min`, tone: 'class' });

  const upcoming = items.filter((i) => i.at >= now - DAY).sort((a, b) => a.at - b.at);
  // Group by Kenya week (Monday).
  const groups = new Map<string, Item[]>();
  for (const it of upcoming) {
    const d = new Date(it.at + 3 * 3_600_000);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
    const key = monday.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), it]);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Calendar</h1>
      <p className="mt-1 text-ink/60">Kenya time. Your weekly live class is shared by your facilitator; office hours and group classes you book appear here.</p>
      {!upcoming.length && <p className="mt-8 rounded-3xl bg-card p-8 text-center text-ink/60">Nothing coming up yet.</p>}
      <div className="mt-8 space-y-8">
        {[...groups].map(([wk, list]) => (
          <section key={wk}>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-tan">Week of {new Date(`${wk}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</p>
            <ol className="mt-3 space-y-2">
              {list.map((it, i) => (
                <li key={i} className="flex gap-4 rounded-2xl border border-border bg-white p-4">
                  <div className="w-14 shrink-0 text-center">
                    <p className="text-xs font-semibold uppercase text-tan">{nairobi(it.at, { weekday: 'short' })}</p>
                    <p className="font-serif text-2xl font-semibold leading-none text-ink">{nairobi(it.at, { day: 'numeric' })}</p>
                    <p className="text-xs text-ink/50">{nairobi(it.at, { month: 'short' })}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{it.title}</p>
                    {it.sub && <p className="text-sm text-ink/60">{it.sub}</p>}
                    {(it.tone === 'office' || it.tone === 'class') && <p className="text-xs text-ink/45">{nairobi(it.at, { hour: '2-digit', minute: '2-digit' })}</p>}
                  </div>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${TONE[it.tone]}`} aria-hidden>
                    {ICON[it.tone]}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

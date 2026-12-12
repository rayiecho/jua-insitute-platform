import { courseRecords, portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Achievements · Jua' };

type Badge = { icon: string; title: string; how: string; got: boolean; progress?: [number, number] };
const DAY = 86_400_000;

/** The longest and current run of days with learning (a lesson or practice), Kenya time. */
function streaks(days: Set<string>) {
  const key = (t: number) => new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
  let current = 0;
  for (let t = Date.now(), first = true; ; t -= DAY, first = false) {
    if (days.has(key(t))) current++;
    else if (!first) break;
  }
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const d of [...days].sort()) {
    const t = Date.parse(d);
    run = prev && t - prev === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best };
}

/** Achievements: badges for real milestones, and the learning streak. */
export default async function AchievementsPage() {
  const { admin, learner } = await portalLearner('/dashboard/achievements');
  const [records, { data: done }, { data: practice }, { count: posts }, { data: mission }, { data: folio }] = await Promise.all([
    courseRecords(admin, learner.id),
    admin.from('lesson_completions').select('completed_at').eq('user_id', learner.id),
    admin.from('practice_days').select('day, items').eq('user_id', learner.id),
    admin.from('community_posts').select('id', { count: 'exact', head: true }).eq('user_id', learner.id),
    admin.from('mission_workspaces').select('data').eq('user_id', learner.id).maybeSingle(),
    admin.from('portfolios').select('published').eq('user_id', learner.id).maybeSingle(),
  ]);
  const lessons = done?.length ?? 0;
  const days = new Set<string>([...(done ?? []).map((d) => new Date(Date.parse(d.completed_at) + 3 * 3_600_000).toISOString().slice(0, 10)), ...(practice ?? []).filter((p) => p.items > 0).map((p) => String(p.day))]);
  const { current, best } = streaks(days);
  const practised = (practice ?? []).reduce((n, p) => n + (p.items ?? 0), 0);
  const certs = records.filter((r) => r.certificateId).length;
  const quizzes = records.flatMap((r) => r.quizzes);
  const perfect = quizzes.some((q) => q.total > 0 && q.best === q.total);
  const m = (mission?.data ?? {}) as { problem?: { statement?: string }; pitch?: string };

  const badges: Badge[] = [
    { icon: '🌱', title: 'First step', how: 'Finish your first lesson', got: lessons >= 1 },
    { icon: '📚', title: 'Ten lessons', how: 'Finish 10 lessons', got: lessons >= 10, progress: [Math.min(lessons, 10), 10] },
    { icon: '🔥', title: 'One-week streak', how: 'Learn 7 days in a row', got: best >= 7, progress: [Math.min(best, 7), 7] },
    { icon: '🏃', title: 'Fifty lessons', how: 'Finish 50 lessons', got: lessons >= 50, progress: [Math.min(lessons, 50), 50] },
    { icon: '🎯', title: 'Full marks', how: 'Get every question right in a quiz', got: perfect },
    { icon: '🧠', title: 'Practice habit', how: 'Answer 100 practice questions', got: practised >= 100, progress: [Math.min(practised, 100), 100] },
    { icon: '💬', title: 'Voice in the room', how: 'Post in Community', got: (posts ?? 0) > 0 },
    { icon: '🌍', title: 'Mission found', how: 'Write your problem statement in the Mission builder', got: !!m.problem?.statement },
    { icon: '🎤', title: 'Ready to pitch', how: 'Write your pitch in the Mission builder', got: !!m.pitch },
    { icon: '🗂️', title: 'Portfolio live', how: 'Publish your portfolio', got: !!folio?.published },
    { icon: '🎓', title: 'Certified', how: 'Earn a certificate', got: certs >= 1 },
    { icon: '🏆', title: 'All programmes', how: 'Earn a certificate in every programme you joined', got: records.length > 0 && certs === records.length, progress: records.length ? [certs, records.length] : undefined },
  ];
  const got = badges.filter((b) => b.got).length;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Achievements</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          [`${current}`, current === 1 ? 'day streak' : 'days streak', 'Learn something today to keep it going.'],
          [`${best}`, 'best streak', 'Your longest run of days in a row.'],
          [`${got}/${badges.length}`, 'badges', 'Earned for real milestones.'],
        ].map(([n, l, s]) => (
          <div key={l} className="rounded-3xl bg-ink p-5 text-white">
            <p className="font-serif text-4xl font-semibold text-gold">{n}</p>
            <p className="font-semibold">{l}</p>
            <p className="mt-1 text-sm text-white/60">{s}</p>
          </div>
        ))}
      </div>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((b) => (
          <li key={b.title} className={`rounded-3xl border p-5 ${b.got ? 'border-gold bg-gold/10' : 'border-border bg-white'}`}>
            <div className="flex items-center gap-3">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${b.got ? 'bg-gold/30' : 'bg-card grayscale'}`} aria-hidden>
                {b.icon}
              </span>
              <div>
                <p className="font-semibold text-ink">{b.title}</p>
                <p className="text-sm text-ink/60">{b.got ? 'Earned ✓' : b.how}</p>
              </div>
            </div>
            {!b.got && b.progress && (
              <div className="mt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-border">
                  <div className="h-full bg-gold" style={{ width: `${Math.round((b.progress[0] / b.progress[1]) * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs text-ink/50">
                  {b.progress[0]} of {b.progress[1]}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

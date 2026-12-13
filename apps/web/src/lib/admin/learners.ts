import type { createAdminClient } from '@/lib/supabase/admin';
import { oldProgramIds } from '@/lib/courses/old';
import { courseOrder } from '@/lib/learn/progress';

type Admin = ReturnType<typeof createAdminClient>;
type Row<T> = T & Record<string, unknown>;

export type LearnerStatus = 'finished' | 'on_track' | 'nudge' | 'not_started';
export const STATUS_LABEL: Record<LearnerStatus, string> = {
  finished: 'Finished',
  on_track: 'On track',
  nudge: 'Needs a nudge',
  not_started: 'Not started',
};
export const STATUS_TONE: Record<LearnerStatus, string> = {
  finished: 'bg-emerald-50 text-emerald-800',
  on_track: 'bg-gold/20 text-ink',
  nudge: 'bg-red-50 text-red-800',
  not_started: 'bg-ink/5 text-ink/55',
};
const DAY = 86400_000;
const NUDGE_AFTER_DAYS = 7;

export type CourseProgress = {
  courseId: string;
  courseTitle: string;
  done: number;
  total: number;
  pct: number;
  current: { id: string; title: string; slug: string } | null;
  live?: boolean;
  seen?: string;
};

export type LearnerSummary = {
  id: string;
  name: string;
  email: string;
  joined: string;
  lastActive: string | null;
  main: CourseProgress | null;
  courses: CourseProgress[];
  quizAvg: number | null; // % across best attempt per quiz
  startScore: { score: number; total: number } | null;
  checkupScore: { score: number; total: number } | null;
  wpmFirst: number | null;
  wpmLast: number | null;
  status: LearnerStatus;
  activeThisWeek: boolean;
};

const START_ID = 'itf-w00-start';
const CHECKUP_ID = 'itf-w04-l12';

const latest = (...dates: (string | null | undefined)[]) => dates.filter(Boolean).sort().at(-1) ?? null;

/** Everything the learner list and learner page need, read in a few queries. */
export async function loadLearners(admin: Admin, onlyUserId?: string) {
  // One learner (their page) or everyone (the list).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scoped = (table: string, cols: string): PromiseLike<{ data: any[] | null }> => {
    const q = admin.from(table).select(cols);
    return onlyUserId ? q.eq('user_id', onlyUserId) : q;
  };
  const usersQ = admin.from('platform_users').select('id, first_name, last_name, email, created_at').is('archived_at', null).order('created_at', { ascending: false });
  const [{ data: users }, { data: enrollments }, { data: completions }, { data: attempts }, { data: practice }, { data: subs }, { data: courses }, { data: marker }, old] = await Promise.all([
    onlyUserId ? usersQ.eq('id', onlyUserId) : usersQ,
    scoped('enrollments', 'user_id, course_id, enrolled_at, last_viewed_at'),
    scoped('lesson_completions', 'user_id, node_id, completed_at'),
    scoped('lesson_quiz_attempts', `user_id, node_id, score, total, created_at${onlyUserId ? ', answers' : ''}`),
    scoped('practice_results', 'user_id, node_id, sim, data, created_at'),
    scoped('student_assignments_progress', `id, user_id, grading_status, score_achieved, updated_at${onlyUserId ? ', ai_feedback_report, assignment:course_assignments(title, max_score)' : ''}`),
    admin.from('courses').select('id, title, status'),
    admin.from('curriculum_nodes').select('id, external_id').in('external_id', [START_ID, CHECKUP_ID]),
    oldProgramIds(admin),
  ]);

  const courseTitle = new Map((courses ?? []).map((c) => [c.id, c.title as string]));
  const courseIds = [...new Set((enrollments ?? []).map((e) => e.course_id as string))];
  const orders = new Map(await Promise.all(courseIds.map(async (id) => [id, await courseOrder(admin, id)] as const)));
  const startNode = marker?.find((m) => m.external_id === START_ID)?.id;
  const checkNode = marker?.find((m) => m.external_id === CHECKUP_ID)?.id;

  const group = <T extends { user_id: string }>(rows: T[] | null) => {
    const m = new Map<string, T[]>();
    for (const r of rows ?? []) m.set(r.user_id, [...(m.get(r.user_id) ?? []), r]);
    return m;
  };
  const enrBy = group(enrollments as Row<{ user_id: string; course_id: string; enrolled_at: string; last_viewed_at: string | null }>[]);
  const compBy = group(completions as Row<{ user_id: string; node_id: string; completed_at: string }>[]);
  const attBy = group(attempts as Row<{ user_id: string; node_id: string; score: number; total: number; created_at: string }>[]);
  const pracBy = group(practice as Row<{ user_id: string; node_id: string; sim: string; data: { wpm?: number }; created_at: string }>[]);
  const subBy = group(subs as Row<{ user_id: string; updated_at: string }>[]);

  const summaries: LearnerSummary[] = (users ?? []).map((u) => {
    const done = new Set((compBy.get(u.id) ?? []).map((c) => c.node_id));
    const myCourses: CourseProgress[] = (enrBy.get(u.id) ?? [])
      .map((e) => {
        const flat = orders.get(e.course_id)?.flat ?? [];
        const doneHere = flat.filter((n) => done.has(n.id)).length;
        const next = flat.find((n) => !done.has(n.id)) ?? null;
        return {
          courseId: e.course_id,
          courseTitle: courseTitle.get(e.course_id) ?? 'Course',
          done: doneHere,
          total: flat.length,
          pct: flat.length ? Math.round((doneHere / flat.length) * 100) : 0,
          current: next ? { id: next.id, title: next.title, slug: next.slug } : null,
          live: (courses ?? []).find((c) => c.id === e.course_id)?.status === 'live',
          seen: e.last_viewed_at ?? e.enrolled_at,
        };
      })
      // Old programs that are switched off are left out.
      .filter((c) => !old.has(c.courseId))
      // The live course first, then the one used most recently.
      .sort((a, b) => Number(b.live) - Number(a.live) || String(b.seen).localeCompare(String(a.seen)));

    const att = attBy.get(u.id) ?? [];
    const bestByNode = new Map<string, { score: number; total: number }>();
    for (const a of att) {
      const b = bestByNode.get(a.node_id);
      if (a.total > 0 && (!b || a.score / a.total > b.score / b.total)) bestByNode.set(a.node_id, { score: a.score, total: a.total });
    }
    const quizzes = [...bestByNode.entries()].filter(([id]) => id !== startNode);
    const quizAvg = quizzes.length ? Math.round((quizzes.reduce((n, [, b]) => n + b.score / b.total, 0) / quizzes.length) * 100) : null;
    const firstAt = (node?: string) => att.filter((a) => a.node_id === node).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    const lastAt = (node?: string) => att.filter((a) => a.node_id === node).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const s = firstAt(startNode);
    const c = lastAt(checkNode);
    const typing = (pracBy.get(u.id) ?? []).filter((p) => p.sim === 'typing-trainer' && typeof p.data?.wpm === 'number').sort((a, b) => a.created_at.localeCompare(b.created_at));

    const lastActive = latest(
      ...(compBy.get(u.id) ?? []).map((x) => x.completed_at),
      ...att.map((x) => x.created_at),
      ...(pracBy.get(u.id) ?? []).map((x) => x.created_at),
      ...(subBy.get(u.id) ?? []).map((x) => x.updated_at),
      ...(enrBy.get(u.id) ?? []).map((x) => x.last_viewed_at),
    );
    const main = myCourses[0] ?? null;
    const status: LearnerStatus = !main || (main.done === 0 && !att.length)
      ? 'not_started'
      : main.total > 0 && main.done >= main.total
        ? 'finished'
        : lastActive && Date.now() - new Date(lastActive).getTime() < NUDGE_AFTER_DAYS * DAY
          ? 'on_track'
          : 'nudge';

    return {
      id: u.id,
      name: `${u.first_name} ${u.last_name}`.trim(),
      email: u.email,
      joined: u.created_at,
      lastActive,
      main,
      courses: myCourses,
      quizAvg,
      startScore: s ? { score: s.score, total: s.total } : null,
      checkupScore: c ? { score: c.score, total: c.total } : null,
      wpmFirst: typing[0]?.data.wpm ?? null,
      wpmLast: typing.at(-1)?.data.wpm ?? null,
      status,
      activeThisWeek: Boolean(lastActive && Date.now() - new Date(lastActive).getTime() < 7 * DAY),
    };
  });

  return { summaries, orders, completions: compBy, attempts: attBy, practice: pracBy, submissions: subs ?? [], courseTitle };
}

/** "3 days ago", "today", for last-active columns. */
export function ago(iso: string | null) {
  if (!iso) return 'never';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d} days ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

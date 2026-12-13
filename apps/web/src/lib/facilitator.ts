import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';

export type Fac = { id: string; email: string; name: string; role: string; bio: string | null; subjects: string | null; location: string | null; meeting_link: string | null; photo?: string | null; active: boolean };
type Db = ReturnType<typeof createAdminClient>;

/**
 * Who is looking at the facilitator dashboard, and which learners they may see:
 * a facilitator sees the learners of the programmes they are assigned to (Admin → Facilitators),
 * plus anyone who booked them. The super admin and Learning & support see every programme.
 */
export const facilitatorContext = cache(async () => {
  const user = await getSessionUser();
  if (!user) return null;
  const admin = createAdminClient();
  const [{ data: fac }, access] = await Promise.all([admin.from('facilitators').select('*').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle(), staffAccess(user.email)]);
  // Learning & support see every programme; so does the super admin using "View as" Facilitator.
  const seeAll = has(access, 'learning') || !!access?.viewAs;
  const me = (fac ?? null) as Fac | null;
  if (!me && !seeAll) return { user, admin, me, allowed: false as const, seeAll, courseIds: [] as string[], courses: [] as { id: string; title: string; slug: string }[] };
  let courseIds: string[];
  if (seeAll) {
    const { data } = await admin.from('courses').select('id').neq('status', 'hidden');
    courseIds = (data ?? []).map((c) => c.id as string);
  } else {
    const { data } = await admin.from('facilitator_courses').select('course_id').eq('facilitator_id', me!.id);
    courseIds = (data ?? []).map((c) => c.course_id as string);
  }
  const { data: courses } = courseIds.length ? await admin.from('courses').select('id, title, slug').in('id', courseIds).order('title') : { data: [] };
  return { user, admin, me, allowed: true as const, seeAll, courseIds, courses: (courses ?? []) as { id: string; title: string; slug: string }[] };
});
export type FacCtx = NonNullable<Awaited<ReturnType<typeof facilitatorContext>>>;

const chunks = <T,>(a: T[], n = 120) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export type MyLearner = { id: string; first_name: string; last_name: string; email: string; courseIds: string[]; booked: boolean };

/** The learners this person may see, with the programmes they share. */
export async function myLearners(ctx: FacCtx): Promise<MyLearner[]> {
  const { admin, me, courseIds } = ctx;
  const [{ data: enr }, { data: bk }] = await Promise.all([
    courseIds.length ? admin.from('enrollments').select('user_id, course_id').in('course_id', courseIds).limit(5000) : Promise.resolve({ data: [] as { user_id: string; course_id: string }[] }),
    me ? admin.from('bookings').select('user_id').eq('facilitator_id', me.id).limit(2000) : Promise.resolve({ data: [] as { user_id: string }[] }),
  ]);
  const by = new Map<string, { courseIds: string[]; booked: boolean }>();
  for (const e of enr ?? []) by.set(e.user_id, { courseIds: [...(by.get(e.user_id)?.courseIds ?? []), e.course_id], booked: false });
  for (const b of bk ?? []) by.set(b.user_id, { courseIds: by.get(b.user_id)?.courseIds ?? [], booked: true });
  const ids = [...by.keys()];
  const people: { id: string; first_name: string; last_name: string; email: string }[] = [];
  for (const part of chunks(ids)) {
    const { data } = await admin.from('platform_users').select('id, first_name, last_name, email').in('id', part);
    people.push(...((data ?? []) as typeof people));
  }
  return people.map((p) => ({ ...p, ...by.get(p.id)! })).sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`));
}

/** May this person open this learner's records? */
export async function maySeeLearner(ctx: FacCtx, userId: string) {
  if (ctx.seeAll) return true;
  const { admin, me, courseIds } = ctx;
  const [{ count: e }, { count: b }] = await Promise.all([
    courseIds.length ? admin.from('enrollments').select('user_id', { count: 'exact', head: true }).eq('user_id', userId).in('course_id', courseIds) : Promise.resolve({ count: 0 }),
    me ? admin.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('facilitator_id', me.id) : Promise.resolve({ count: 0 }),
  ]);
  return (e ?? 0) + (b ?? 0) > 0;
}

/** Progress and last activity for a set of learners in the given programmes. */
export async function learnerProgress(admin: Db, ids: string[], courseIds: string[]) {
  const total = new Map<string, number>();
  const nodeCourse = new Map<string, string>();
  if (courseIds.length) {
    const { data: nodes } = await admin.from('curriculum_nodes').select('id, course_id').in('course_id', courseIds).neq('content_status', 'draft').not('week_id', 'is', null);
    for (const n of nodes ?? []) {
      nodeCourse.set(n.id, n.course_id);
      total.set(n.course_id, (total.get(n.course_id) ?? 0) + 1);
    }
  }
  const done = new Map<string, Map<string, number>>();
  const last = new Map<string, number>();
  const week = new Map<string, number>();
  const since = Date.now() - 7 * 86_400_000;
  for (const part of chunks(ids)) {
    if (!part.length) continue;
    const { data } = await admin.from('lesson_completions').select('user_id, node_id, completed_at').in('user_id', part).limit(20000);
    for (const c of data ?? []) {
      const t = Date.parse(c.completed_at);
      last.set(c.user_id, Math.max(last.get(c.user_id) ?? 0, t));
      if (t >= since) week.set(c.user_id, (week.get(c.user_id) ?? 0) + 1);
      const course = nodeCourse.get(c.node_id);
      if (!course) continue;
      const m = done.get(c.user_id) ?? new Map<string, number>();
      m.set(course, (m.get(course) ?? 0) + 1);
      done.set(c.user_id, m);
    }
  }
  return { total, done, last, week };
}

export const ago = (t: number | undefined) => {
  if (!t) return 'Not started';
  const d = Math.floor((Date.now() - t) / 86_400_000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`;
};

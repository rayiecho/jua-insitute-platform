import { redirect } from 'next/navigation';
import { pushInBackground, pushToUsers } from '@/lib/push';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { courseOrder } from '@/lib/learn/progress';
import { oldProgramIds } from '@/lib/courses/old';
import { computeResults, requirementText, type ResultsConfig } from '@/lib/learn/results';
import { sendEmail, emailConfigured } from '@/lib/email/send';

export type Db = ReturnType<typeof createAdminClient>;
export const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

export type Learner = { id: string; email: string; first_name: string; last_name: string; created_at: string };

/** Learners who signed in without an application are stored as "there": treat that as no name yet. */
export const fullName = (l: { first_name?: string | null; last_name?: string | null }) =>
  [l.first_name === 'there' ? '' : l.first_name, l.last_name].filter(Boolean).join(' ').trim();
/** What other learners see: first name and an initial, never the full name or email. */
export const shortName = (l: { first_name?: string | null; last_name?: string | null } | null) => {
  if (!l || !l.first_name || l.first_name === 'there') return 'Jua learner';
  return `${l.first_name}${l.last_name ? ` ${l.last_name[0].toUpperCase()}.` : ''}`;
};

/** The signed-in learner, or off to the login page. For pages under /dashboard. */
export async function portalLearner(next = '/dashboard') {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  const admin = createAdminClient();
  const { data } = await admin.from('platform_users').select('id, email, first_name, last_name, created_at').eq('id', user.id).maybeSingle();
  const learner: Learner = data ?? { id: user.id, email: user.email ?? '', first_name: 'there', last_name: '', created_at: user.created_at };
  return { user, admin, learner, hasRow: Boolean(data) };
}

export type Cv = {
  headline?: string;
  summary?: string;
  skills?: string;
  languages?: string;
  experience?: { role: string; place: string; dates: string; details: string }[];
  education?: { award: string; place: string; dates: string }[];
  referees?: string;
};
export type Profile = { user_id: string; student_no: number; phone: string | null; location: string | null; bio: string | null; photo: string | null; cv: Cv; created_at: string };

/** The learner's profile, made on first use (this is when the student number is given). */
export async function profileOf(admin: Db, userId: string): Promise<Profile | null> {
  const { data } = await admin.from('learner_profiles').select('*').eq('user_id', userId).maybeSingle();
  if (data) return data as Profile;
  const { data: made } = await admin.from('learner_profiles').insert({ user_id: userId }).select('*').maybeSingle();
  if (made) return made as Profile;
  // Another tab made it first. Not the same read as above: identical reads in one render are answered from memory.
  const { data: again } = await admin.from('learner_profiles').select('*').eq('user_id', userId).limit(1).maybeSingle();
  return (again as Profile) ?? null;
}
export const studentNo = (p: Pick<Profile, 'student_no' | 'created_at'>) => `JUA/${new Date(p.created_at).getFullYear()}/${String(p.student_no).padStart(4, '0')}`;
export const receiptNo = (n: number) => `RCT-${String(n).padStart(5, '0')}`;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function notify(admin: Db, userId: string, title: string, body: string, href: string) {
  await admin.from('notifications').insert({ user_id: userId, title, body, href });
  // The same notice pops up on every device where the learner turned alerts on (lib/push.ts).
  await pushInBackground(pushToUsers(admin, [userId], { title, body, url: href }));
}
/** One notice to many learners: in the app, and as a pop-up on their devices. */
export async function notifyMany(admin: Db, userIds: string[], title: string, body: string, href: string) {
  const ids = [...new Set(userIds)];
  for (let i = 0; i < ids.length; i += 500) await admin.from('notifications').insert(ids.slice(i, i + 500).map((user_id) => ({ user_id, title, body, href })));
  await pushInBackground(pushToUsers(admin, ids, { title, body, url: href }));
}

/** The admitted learners (not in the recycle bin) enrolled in this programme, or in any programme when courseId is null. */
export async function programmeLearners(admin: Db, courseId: string | null) {
  let q = admin.from('enrollments').select('user_id, user:platform_users!inner(archived_at)').is('user.archived_at', null).limit(5000);
  if (courseId) q = q.eq('course_id', courseId);
  const { data } = await q;
  return [...new Set((data ?? []).map((e) => e.user_id as string))];
}

/** Sends an email if sending is set up; a failed email never undoes the action. */
export async function tryEmail(to: string, subject: string, text: string) {
  if (!emailConfigured()) return;
  try {
    await sendEmail({ to, subject, text });
  } catch (e) {
    console.error('portal email failed', (e as Error).message);
  }
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => ALPHABET[b % 32]).join('');

/** Records a stamped document (once per learner, kind and ref) so its code can be checked at /verify/<code>. */
export async function issue(admin: Db, userId: string, kind: string, ref: string, title: string) {
  const mine = (cols: string) => admin.from('issued_documents').select(cols).eq('user_id', userId).eq('kind', kind).eq('ref', ref).maybeSingle();
  const { data } = await mine('code, issued_at');
  if (data) return data as unknown as { code: string; issued_at: string };
  const { data: made } = await admin.from('issued_documents').insert({ code: newCode(), user_id: userId, kind, ref, title }).select('code, issued_at').maybeSingle();
  if (made) return made as { code: string; issued_at: string };
  // Another tab made it first. Other columns, because an identical read in one render is answered from memory.
  return (await mine('issued_at, code, kind')).data as unknown as { code: string; issued_at: string } | null;
}

/** The learner's typing certificate: their best passed 1-minute typing test, if any. */
export async function typingCertificate(admin: Db, userId: string) {
  const { data } = await admin.from('typing_results').select('id, wpm, accuracy, created_at').eq('user_id', userId).eq('stage', 11).eq('passed', true).order('wpm', { ascending: false }).limit(1).maybeSingle();
  return (data as { id: string; wpm: number; accuracy: number; created_at: string } | null) ?? null;
}

export const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' });

export type CourseRecord = {
  courseId: string;
  title: string;
  slug: string;
  enrolledAt: string;
  done: number;
  total: number;
  pct: number;
  nextSlug: string | null;
  weeks: { id: string; label: string; done: number; total: number }[];
  quizzes: { title: string; best: number; total: number }[];
  average: number | null;
  startScore: string | null;
  finalScore: string | null;
  certificateId: string | null;
  completedAt: string | null;
  /** The final test was taken but the certificate is not earned yet: what it still needs, and where. */
  certNeeds: { text: string; slug: string | null } | null;
};

/** Everything a learner has done in each enrolled course: progress, quiz results, certificate. */
export async function courseRecords(admin: Db, userId: string): Promise<CourseRecord[]> {
  const { data: all } = await admin.from('enrollments').select('course_id, enrolled_at, course:courses(title, slug, status)').eq('user_id', userId).order('last_viewed_at', { ascending: false, nullsFirst: false });
  // Old programs that are switched off are left out (lib/courses/old.ts).
  const old = await oldProgramIds(admin);
  const enr = (all ?? []).filter((e) => !old.has(e.course_id));
  if (!enr.length) return [];
  const [{ data: done }, { data: attempts }, { data: nodes }] = await Promise.all([
    admin.from('lesson_completions').select('node_id, completed_at').eq('user_id', userId),
    admin.from('lesson_quiz_attempts').select('id, node_id, score, total, created_at').eq('user_id', userId).order('created_at', { ascending: false }),
    admin.from('curriculum_nodes').select('id, course_id, blocks').in('course_id', enr.map((e) => e.course_id)).eq('lesson_type', 'quiz').not('external_id', 'is', null),
  ]);
  const doneAt = new Map((done ?? []).map((d) => [d.node_id, d.completed_at as string]));
  return Promise.all(
    enr.map(async (e) => {
      const course = one(e.course as unknown as { title: string; slug: string } | { title: string; slug: string }[]);
      const { weeks, flat } = await courseOrder(admin, e.course_id);
      const finished = flat.filter((n) => doneAt.has(n.id));
      const best = new Map<string, { score: number; total: number }>();
      for (const a of attempts ?? []) {
        const b = best.get(a.node_id);
        if (!b || a.score > b.score) best.set(a.node_id, { score: a.score, total: a.total });
      }
      const tests = flat.filter((n) => n.lesson_type === 'quiz');
      const lessons = flat.filter((n) => n.lesson_type !== 'quiz' && best.has(n.id) && best.get(n.id)!.total > 0);
      const quizzes = lessons.map((n) => ({ title: n.title, best: best.get(n.id)!.score, total: best.get(n.id)!.total }));
      const average = quizzes.length ? Math.round((quizzes.reduce((s, q) => s + q.best / q.total, 0) / quizzes.length) * 100) : null;
      // The certificate: the newest final attempt that earned it.
      let certificateId: string | null = null;
      let completedAt: string | null = null;
      let finalScore: string | null = null;
      let startScore: string | null = null;
      let certNeeds: CourseRecord['certNeeds'] = null;
      for (const n of (nodes ?? []).filter((x) => x.course_id === e.course_id)) {
        const cfg = ((n.blocks ?? []) as { type: string }[]).find((b) => b.type === 'results') as (ResultsConfig & { type: string }) | undefined;
        if (!cfg?.certificate) continue;
        for (const a of (attempts ?? []).filter((x) => x.node_id === n.id).slice(0, 5)) {
          const r = await computeResults(n.id, userId, cfg, a.id);
          if (!r) continue;
          finalScore ??= `${r.sameScore + r.newScore}/${r.outOf + r.newOutOf}`;
          if (r.hasStart) startScore ??= `${r.startScore}/${r.outOf}`;
          if (!certNeeds && !r.certificate?.earned) {
            const project = /capstone_steps/.test(cfg.certificate.requires ?? '') ? ` You have ${r.steps ?? 0}${r.stepsTotal ? ` of ${r.stepsTotal}` : ''} project steps done: finish the project in the last lesson, and the certificate appears here.` : '';
            certNeeds = { text: `The certificate needs ${requirementText(cfg.certificate.requires ?? null, r.outOf)}.${project}`, slug: flat.find((x) => x.id === n.id)?.slug ?? null };
          }
          if (r.certificate?.earned) {
            certNeeds = null;
            certificateId = a.id;
            completedAt = a.created_at;
            finalScore = `${r.sameScore + r.newScore}/${r.outOf + r.newOutOf}`;
            break;
          }
        }
      }
      if (!startScore && tests[0] && best.has(tests[0].id) && best.get(tests[0].id)!.total > 0) startScore = `${best.get(tests[0].id)!.score}/${best.get(tests[0].id)!.total}`;
      return {
        courseId: e.course_id,
        title: course?.title ?? 'Course',
        slug: course?.slug ?? '',
        enrolledAt: e.enrolled_at,
        done: finished.length,
        total: flat.length,
        pct: flat.length ? Math.round((finished.length / flat.length) * 100) : 0,
        nextSlug: (flat.find((n) => !doneAt.has(n.id)) ?? flat.at(-1))?.slug ?? null,
        weeks: weeks
          .map((w) => {
            const ns = flat.filter((n) => n.week_id === w.id);
            return { id: w.id, label: `Week ${w.week_number}: ${w.title}`, done: ns.filter((n) => doneAt.has(n.id)).length, total: ns.length };
          })
          .filter((w) => w.total),
        quizzes,
        average,
        startScore,
        finalScore,
        certificateId,
        completedAt,
        certNeeds: certificateId ? null : certNeeds,
      };
    }),
  );
}

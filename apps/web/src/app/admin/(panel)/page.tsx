import Link from 'next/link';
import { oldProgramIds } from '@/lib/courses/old';
import { redirect } from 'next/navigation';
import { assertAdminPage, getSessionUser, staffAccess } from '@/lib/auth/guards';
import { ROLES } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { Badge, MiniBars, Panel, StatCard } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

const CAT = 2 * 3600_000; // Kigali/Central Africa time, UTC+2 — how the admin reads the days
const dayKey = (iso: string) => new Date(new Date(iso).getTime() + CAT).toISOString().slice(0, 10);
const lastDays = (n: number) => {
  const today = new Date(Date.now() + CAT);
  return Array.from({ length: n }, (_, i) => new Date(today.getTime() - (n - 1 - i) * 86400_000).toISOString().slice(0, 10));
};
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
};

export default async function AdminOverviewPage() {
  // The overview shows numbers from every area: the super admin's. Other staff start at their first section.
  const access = await staffAccess((await getSessionUser())?.email);
  if (access && !access.super) {
    const first = access.roles.flatMap((r) => ROLES[r].pages)[0];
    if (first) redirect(first);
  }
  await assertAdminPage();
  const db = createAdminClient();
  const since14 = new Date(Date.now() - 14 * 86400_000).toISOString();
  const since7 = new Date(Date.now() - 7 * 86400_000).toISOString();

  const [users, enrollments, courses, nodes, completions14, views14, messages, applications, classes, failedVideos, recentUsers, cost30, seatRequests] = await Promise.all([
    db.from('platform_users').select('id, created_at'),
    db.from('enrollments').select('user_id, course_id'),
    db.from('courses').select('id, title, status').order('created_at'),
    db.from('curriculum_nodes').select('id, course_id'),
    db.from('lesson_completions').select('user_id, node_id, completed_at').gte('completed_at', since14),
    db.from('page_views').select('visitor_id, created_at').gte('created_at', since14),
    db.from('inquiries').select('id, kind, name, created_at').eq('status', 'new').order('created_at', { ascending: false }).limit(5),
    db.from('enrollment_applications').select('id, first_name, last_name, created_at, course:courses!inner(title, status)').eq('status', 'pending').neq('course.status', 'hidden').order('created_at', { ascending: false }).limit(5),
    db.from('class_sessions').select('id, scheduled_start, duration_minutes, status, course:courses(title)').eq('status', 'scheduled').gte('scheduled_start', new Date(Date.now() - 2 * 3600_000).toISOString()).order('scheduled_start').limit(4),
    db.from('video_jobs').select('id, node:curriculum_nodes!inner(id)', { count: 'exact', head: true }).eq('status', 'failed').is('node.video_url', null).neq('node.lesson_type', 'quiz').neq('node.content_status', 'draft').not('node.external_id', 'is', null),
    db.from('platform_users').select('first_name, last_name, created_at').order('created_at', { ascending: false }).limit(5),
    db.from('session_usage_log').select('estimated_cost_usd').gte('created_at', new Date(Date.now() - 30 * 86400_000).toISOString()),
    db.from('class_session_enrollments').select('class_session_id, requested_at, learner:platform_users(first_name, last_name), session:class_sessions(scheduled_start, course:courses(title))').eq('status', 'requested').limit(10),
  ]);
  const old = await oldProgramIds(db);

  const enrolledLearners = new Set((enrollments.data ?? []).map((e) => e.user_id)).size;
  const days14 = lastDays(14);
  const comps = completions14.data ?? [];
  const comps7 = comps.filter((c) => c.completed_at >= since7);
  const active7 = new Set(comps7.map((c) => c.user_id)).size;
  const views = views14.data ?? [];
  const visitors7 = new Set(views.filter((v) => v.created_at >= since7).map((v) => v.visitor_id)).size;
  const visitorsByDay = days14.map((d) => ({ day: d, value: new Set(views.filter((v) => dayKey(v.created_at) === d).map((v) => v.visitor_id)).size }));
  const lessonsByDay = days14.map((d) => ({ day: d, value: comps.filter((c) => dayKey(c.completed_at) === d).length }));
  const spend30 = (cost30.data ?? []).reduce((a, r) => a + Number(r.estimated_cost_usd ?? 0), 0);

  // Per-program: learners and lessons completed (all time would need another query; last 14 days is the live signal).
  const lessonsByCourse = new Map<string, number>();
  for (const n of nodes.data ?? []) lessonsByCourse.set(n.course_id, (lessonsByCourse.get(n.course_id) ?? 0) + 1);
  const courseOfNode = new Map((nodes.data ?? []).map((n) => [n.id, n.course_id]));
  const recentByCourse = new Map<string, number>();
  for (const c of comps) {
    const cid = courseOfNode.get(c.node_id);
    if (cid) recentByCourse.set(cid, (recentByCourse.get(cid) ?? 0) + 1);
  }
  const learnersByCourse = new Map<string, number>();
  for (const e of enrollments.data ?? []) learnersByCourse.set(e.course_id, (learnersByCourse.get(e.course_id) ?? 0) + 1);

  const attention = [
    ...(messages.data ?? []).map((m) => ({
      key: `m${m.id}`,
      href: '/admin/inquiries',
      tone: 'amber' as const,
      tag: m.kind === 'hub_request' ? 'Hub request' : m.kind === 'get_involved' ? 'Get involved' : 'Message',
      text: `${m.name} sent a message`,
      when: m.created_at,
    })),
    ...(applications.data ?? []).map((a) => {
      const c = Array.isArray(a.course) ? a.course[0] : a.course;
      return {
        key: `a${a.id}`,
        href: '/admin/applications',
        tone: 'neutral' as const,
        tag: 'Application',
        text: `${a.first_name} ${a.last_name} applied${c?.title ? ` to ${c.title}` : ''}, email not verified yet`,
        when: a.created_at,
      };
    }),
    ...(seatRequests.data ?? []).map((r, i) => {
      const l = Array.isArray(r.learner) ? r.learner[0] : r.learner;
      const s = Array.isArray(r.session) ? r.session[0] : r.session;
      const c = s ? (Array.isArray(s.course) ? s.course[0] : s.course) : null;
      return {
        key: `s${i}${r.class_session_id}`,
        href: `/admin/classes/${r.class_session_id}`,
        tone: 'amber' as const,
        tag: 'Live class',
        text: `${l?.first_name ?? 'A learner'} ${l?.last_name ?? ''} asked for a seat${c?.title ? ` in ${c.title}` : ''}`,
        when: r.requested_at ?? new Date().toISOString(),
      };
    }),
  ].sort((x, y) => (x.when < y.when ? 1 : -1));

  const hour = new Date(Date.now() + CAT).getUTCHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Date(Date.now() + CAT).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <div>
        <p className="text-sm text-ink/50">{today}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">{greet}, Regan.</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="dark" label="Learners" value={enrolledLearners} sublabel={`${(users.data ?? []).length} accounts in total`} href="/admin/users" />
        <StatCard label="Active this week" value={active7} sublabel="learners who completed a lesson" href="/admin/enrollments" />
        <StatCard label="Lessons completed" value={comps7.length} sublabel="in the last 7 days" />
        <StatCard label="Website visitors" value={visitors7} sublabel="unique, last 7 days" href="/admin/analytics" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Panel title="Needs your attention" action={<Badge tone={attention.length ? 'amber' : 'green'}>{attention.length ? `${attention.length} open` : 'All clear'}</Badge>}>
          {attention.length === 0 && (failedVideos.count ?? 0) === 0 ? (
            <p className="py-6 text-center text-ink/55">Nothing waiting. New messages and applications will appear here.</p>
          ) : (
            <ul className="-my-2 divide-y divide-border">
              {attention.map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <Badge tone={a.tone}>{a.tag}</Badge>
                    <span className="flex-1 text-sm text-ink">{a.text}</span>
                    <span className="whitespace-nowrap text-xs text-ink/45">{ago(a.when)}</span>
                  </Link>
                </li>
              ))}
              {(failedVideos.count ?? 0) > 0 && (
                <li>
                  <Link href="/admin/videos" className="flex items-center gap-3 py-3 hover:opacity-80">
                    <Badge tone="red">Videos</Badge>
                    <span className="flex-1 text-sm text-ink">{failedVideos.count} lesson videos failed to generate</span>
                  </Link>
                </li>
              )}
            </ul>
          )}
        </Panel>

        <Panel title="Live classes coming up" action={<Link href="/admin/classes" className="text-sm font-semibold text-tan hover:text-ink">All classes →</Link>}>
          {(classes.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-ink/55">No classes scheduled.</p>
          ) : (
            <ul className="-my-2 divide-y divide-border">
              {(classes.data ?? []).map((c) => {
                const course = Array.isArray(c.course) ? c.course[0] : c.course;
                const start = new Date(new Date(c.scheduled_start).getTime() + CAT);
                return (
                  <li key={c.id}>
                    <Link href={`/admin/classes/${c.id}`} className="flex items-center gap-4 py-3 hover:opacity-80">
                      <span className="w-14 rounded-xl bg-ink py-1.5 text-center text-white">
                        <span className="block text-[0.65rem] font-semibold uppercase text-gold">{start.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}</span>
                        <span className="block font-serif text-lg font-semibold leading-none">{start.getUTCDate()}</span>
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-semibold text-ink">{course?.title ?? 'Class'}</span>
                        <span className="text-xs text-ink/50">
                          {start.toISOString().slice(11, 16)} CAT · {c.duration_minutes} min
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Website visitors, last 14 days" action={<Link href="/admin/analytics" className="text-sm font-semibold text-tan hover:text-ink">Details →</Link>}>
          <MiniBars data={visitorsByDay} label="visitors" />
        </Panel>
        <Panel title="Lessons completed, last 14 days">
          <MiniBars data={lessonsByDay} label="lessons completed" color="#17140F" />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Programs">
          <div className="-mx-5 -my-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-ink/50">
                  <th className="px-5 py-3 font-semibold">Program</th>
                  <th className="px-3 py-3 text-right font-semibold">Lessons</th>
                  <th className="px-3 py-3 text-right font-semibold">Learners</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">Last 14 days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(courses.data ?? []).filter((c) => !old.has(c.id)).map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3">
                      <span className="font-medium text-ink">{c.title}</span>{' '}
                      {c.status !== 'live' && <Badge>{c.status}</Badge>}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-ink/70">{lessonsByCourse.get(c.id) ?? 0}</td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold text-ink">{learnersByCourse.get(c.id) ?? 0}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-ink/70">{recentByCourse.get(c.id) ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="min-w-0 space-y-6">
          <Panel title="Newest accounts" action={<Link href="/admin/users" className="text-sm font-semibold text-tan hover:text-ink">All →</Link>}>
            <ul className="-my-1 space-y-3">
              {(recentUsers.data ?? []).map((u, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/20 font-serif text-sm font-semibold text-ink">
                    {(u.first_name?.[0] ?? '?').toUpperCase()}
                  </span>
                  <span className="flex-1 text-sm font-medium text-ink">
                    {u.first_name ?? 'Unnamed'} {u.last_name ?? ''}
                  </span>
                  <span className="text-xs text-ink/45">{ago(u.created_at)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <StatCard label="AI & live-class costs" value={`$${spend30.toFixed(2)}`} sublabel="estimated, last 30 days" href="/admin/costs" />
        </div>
      </div>
    </div>
  );
}

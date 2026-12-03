import { ActionButton, ActionForm, Field, LiveRefresh } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { UrlPager } from '@/components/admin/Pager';
import { pageOf } from '@/lib/admin/paging';
import { one, portalLearner, shortName } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
type Who = { first_name: string; last_name: string };
const KIND: Record<string, [string, string]> = { challenge: ['Challenge', 'bg-gold/25 text-ink'], question: ['Question', 'bg-blue-50 text-blue-800'], win: ['Win', 'bg-emerald-50 text-emerald-800'] };
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
};

/** The shared learners' page: post a challenge, help each other. */
export default async function CommunityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { admin, learner } = await portalLearner('/dashboard/community');
  const [{ data: posts }, { data: courses }, sp] = await Promise.all([
    admin.from('community_posts').select('*, author:platform_users(first_name, last_name), course:courses(title)').eq('hidden', false).order('created_at', { ascending: false }).limit(300),
    admin.from('courses').select('id, title').eq('status', 'live').order('title'),
    searchParams,
  ]);
  const { items, pager } = pageOf(posts ?? [], sp, '', 10);
  const { data: replies } = items.length
    ? await admin.from('community_replies').select('id, post_id, user_id, body, created_at, author:platform_users(first_name, last_name)').in('post_id', items.map((p) => p.id)).eq('hidden', false).order('created_at')
    : { data: [] };
  return (
    <div className="max-w-3xl">
      <LiveRefresh />
      <h1 className="font-serif text-3xl font-semibold text-ink">Community</h1>
      <p className="mt-1 text-ink/60">Post a challenge for other learners, ask a question or share a win. Others see only your first name and an initial. Be kind, and never share passwords, PINs or phone numbers.</p>
      <details className="mt-6 rounded-3xl border border-border bg-white p-6" open={!posts?.length}>
        <summary className="cursor-pointer font-semibold text-ink">Write a post</summary>
        <div className="mt-4">
          <ActionForm url="/api/portal" action="post" submit="Post">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kind">
                <select name="kind" className={field}>
                  <option value="challenge">A challenge for others</option>
                  <option value="question">A question</option>
                  <option value="win">A win to share</option>
                </select>
              </Field>
              <Field label="Course">
                <select name="course_id" className={field}>
                  <option value="">Any course</option>
                  {(courses ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Title">
              <input name="title" required maxLength={140} className={field} placeholder="For example: make a button that changes colour" />
            </Field>
            <Field label="Details">
              <textarea name="body" required rows={4} maxLength={2000} className={field} />
            </Field>
          </ActionForm>
        </div>
      </details>
      <div className="mt-6 space-y-4">
        {items.map((p) => {
          const mine = p.user_id === learner.id;
          const rs = (replies ?? []).filter((r) => r.post_id === p.id);
          const course = one(p.course as { title: string } | { title: string }[] | null);
          return (
            <article key={p.id} className="rounded-3xl border border-border bg-white p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full px-2.5 py-1 font-semibold ${KIND[p.kind][1]}`}>{KIND[p.kind][0]}</span>
                {p.solved && <span className="rounded-full bg-emerald-600 px-2.5 py-1 font-semibold text-white">Solved</span>}
                {course && <span className="text-tan">{course.title}</span>}
                <span className="text-ink/50">
                  {shortName(one(p.author as Who | Who[]))}
                  {mine ? ' (you)' : ''} · {ago(p.created_at)}
                </span>
              </div>
              <h2 className="mt-2 font-serif text-xl font-semibold text-ink">{p.title}</h2>
              <p className="mt-2 whitespace-pre-line break-words text-ink/80">{p.body}</p>
              <ul className="mt-4 space-y-2">
                {rs.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-card px-4 py-3 text-sm">
                    <b className="text-ink">{shortName(one(r.author as unknown as Who | Who[]))}</b> <span className="text-xs text-ink/45">{ago(r.created_at)}</span>
                    <p className="whitespace-pre-line break-words text-ink/80">{r.body}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <ActionForm url="/api/portal" action="reply" extra={{ post_id: p.id }} submit="Answer" className="flex flex-wrap items-center gap-3">
                  <input name="body" required maxLength={1500} aria-label="Your answer" placeholder="Write an answer" className={`${field} min-w-[12rem] flex-1`} />
                </ActionForm>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-ink/55">
                {mine && !p.solved && <ActionButton url="/api/portal" action="solved" extra={{ post_id: p.id }} label="Mark as solved" className="hover:text-ink" />}
                {mine && <ActionButton url="/api/portal" action="delete_post" extra={{ post_id: p.id }} label="Delete" ask="Delete this post and its answers?" className="hover:text-red-700" />}
                {!mine && <ActionButton url="/api/portal" action="report" extra={{ post_id: p.id }} label="Report" ask="Report this post to staff?" className="hover:text-red-700" />}
              </div>
            </article>
          );
        })}
        {!items.length && <p className="text-ink/60">No posts yet. Yours can be the first.</p>}
      </div>
      <UrlPager {...pager} noun="posts" boxed />
    </div>
  );
}

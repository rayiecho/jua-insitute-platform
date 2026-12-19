import { UrlPager } from '@/components/admin/Pager';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { pageOf } from '@/lib/admin/paging';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { fullName, longDate, one } from '@/lib/portal/core';
import { kenyaTime } from '@/lib/learnerErrors';

export const dynamic = 'force-dynamic';
type Who = { id: string; first_name: string; last_name: string; email: string };

/** Learners' complaints to answer, and the community page to keep safe. */
export default async function ComplaintsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('learning');
  const admin = createAdminClient();
  const [{ data }, { data: posts }, sp] = await Promise.all([
    admin.from('complaints').select('*, learner:platform_users(id, first_name, last_name, email)').order('created_at', { ascending: false }).limit(1000),
    admin.from('community_posts').select('id, title, body, hidden, reports, created_at, author:platform_users(id, first_name, last_name, email), replies:community_replies(id, body, hidden)').order('reports', { ascending: false }).order('created_at', { ascending: false }).limit(300),
    searchParams,
  ]);
  const order: Record<string, number> = { open: 0, in_progress: 1, resolved: 2 };
  const { items, pager } = pageOf([...(data ?? [])].sort((a, b) => order[a.status] - order[b.status]), sp, '', 10);
  const c = pageOf(posts ?? [], sp, 'p', 10);
  // Reports sent from the learning app's pop-up carry what went wrong (lib/learnerErrors.ts).
  const ids = items.map((x) => x.id as string);
  const { data: tech } = ids.length ? await admin.from('app_errors').select('complaint_id, page, action, status, message, device, created_at').in('complaint_id', ids) : { data: [] };
  const techOf = new Map((tech ?? []).map((t) => [t.complaint_id as string, t as { page: string | null; action: string | null; status: number | null; message: string | null; device: string | null; created_at: string }]));
  return (
    <div className="w-full max-w-5xl">
      <PageHeader title="Complaints and community" description="Answers go to the learner's Support page and their notifications." />
      <div className="space-y-4">
        {items.map((x) => {
          const l = one(x.learner as Who | Who[]);
          return (
            <Panel key={x.id} title={x.subject} action={<span className="text-xs text-ink/50">{`${x.category} · ${longDate(x.created_at)}`}</span>}>
              <p className="text-sm text-ink/60">{l ? `${fullName(l)} · ${l.email}` : ''}</p>
              <p className="mt-2 whitespace-pre-line text-ink/85">{x.body}</p>
              {techOf.has(x.id) && (
                <p className="mt-2 break-words rounded-xl bg-card px-3 py-2 font-mono text-xs text-ink/70">
                  {(() => {
                    const t = techOf.get(x.id)!;
                    return [t.page, t.action && `${t.action}${t.status ? ` (HTTP ${t.status})` : ''}`, t.message, t.device, `${kenyaTime(t.created_at)} Kenya time`].filter(Boolean).join(' · ');
                  })()}{' '}
                  <a href="/admin/issues" className="font-sans font-semibold text-tan">All learner issues →</a>
                </p>
              )}
              <div className="mt-4 border-t border-border pt-4">
                <ActionForm url="/api/admin/portal" action="complaint" extra={{ id: x.id }} submit="Send answer" keep>
                  <textarea name="response" rows={3} aria-label="Answer" defaultValue={x.response ?? ''} placeholder="Your answer to the learner" className={field} />
                  <select name="status" aria-label="Status" defaultValue={x.status === 'open' ? 'resolved' : x.status} className={`${field} max-w-60`}>
                    <option value="open">Received</option>
                    <option value="in_progress">Being looked at</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </ActionForm>
              </div>
            </Panel>
          );
        })}
        {!items.length && <EmptyState title="No complaints" />}
      </div>
      <UrlPager {...pager} noun="complaints" boxed />
      <h2 className="mb-3 mt-12 font-serif text-2xl font-semibold text-ink">Community posts</h2>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-white">
        {c.items.map((p) => (
          <li key={p.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
            <div className={`min-w-0 flex-1 ${p.hidden ? 'opacity-40' : ''}`}>
              <b className="text-ink">{p.title}</b>
              {p.reports > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">{p.reports} reports</span>}
              <p className="line-clamp-3 break-words text-sm text-ink/70">{p.body}</p>
              <p className="text-xs text-ink/50">{one(p.author as unknown as Who | Who[])?.email}</p>
              {(p.replies as { id: string; body: string; hidden: boolean }[]).map((r) => (
                <div key={r.id} className="mt-2 flex items-start gap-3 rounded-xl bg-card px-3 py-2 text-sm">
                  <span className={`min-w-0 flex-1 break-words ${r.hidden ? 'opacity-40' : ''}`}>{r.body}</span>
                  <ActionButton url="/api/admin/portal" action="hide_reply" extra={{ id: r.id, hidden: !r.hidden }} label={r.hidden ? 'Show' : 'Hide'} className="text-xs font-semibold text-tan" />
                </div>
              ))}
            </div>
            <ActionButton url="/api/admin/portal" action="hide_post" extra={{ id: p.id, hidden: !p.hidden }} label={p.hidden ? 'Show again' : 'Hide'} />
          </li>
        ))}
        {!c.items.length && <li className="px-5 py-6 text-sm text-ink/55">No posts yet.</li>}
      </ul>
      <UrlPager {...c.pager} noun="posts" boxed />
    </div>
  );
}

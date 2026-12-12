import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { Badge, EmptyState, PageHeader } from '@/components/admin/ui';
import { MentorRequestForm } from '@/components/admin/MentorRequest';
import { one } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

/** Mentors & coaches: learners' requests from the Mission builder, to connect with the pool. */
export default async function MentorsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await assertAdminPage('learning');
  const status = (await searchParams).status ?? 'open';
  const admin = createAdminClient();
  let q = admin.from('mentor_requests').select('id, kind, topic, message, status, matched_with, note, created_at, user:platform_users(first_name, last_name, email)').order('created_at', { ascending: false }).limit(200);
  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  return (
    <div className="w-full max-w-4xl">
      <PageHeader title="Mentors & coaches" description="Requests from learners in the Mission builder. Connect each one with someone from the pool of mentors and coaches." />
      <div className="mb-4 flex gap-2 text-sm">
        {['open', 'matched', 'closed', 'all'].map((s) => (
          <a key={s} href={`/admin/mentors?status=${s}`} className={`rounded-full px-4 py-1.5 font-semibold capitalize ${status === s ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {s}
          </a>
        ))}
      </div>
      {error && <EmptyState title="Not set up yet" text="Run migration 0031_learning_app.sql first." />}
      {!error && !data?.length && <EmptyState title="No requests here" />}
      <div className="space-y-3">
        {(data ?? []).map((r) => {
          const u = one(r.user as unknown as { first_name: string; last_name: string; email: string } | null);
          return (
            <div key={r.id} className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={r.status === 'open' ? 'amber' : r.status === 'matched' ? 'green' : 'neutral'}>{r.status}</Badge>
                <span className="text-xs font-semibold uppercase text-tan">{r.kind}</span>
                <span className="ml-auto text-xs text-ink/50">{new Date(r.created_at).toLocaleDateString('en-GB')}</span>
              </div>
              <p className="mt-2 font-semibold text-ink">{r.topic}</p>
              <p className="text-sm text-ink/60">
                {[u?.first_name, u?.last_name].filter(Boolean).join(' ') || 'Learner'} · {u?.email}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm text-ink/80">{r.message}</p>
              <MentorRequestForm id={r.id} status={r.status} matched={r.matched_with} note={r.note} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

import Link from 'next/link';
import { Badge, EmptyState, PageHeader, Panel, StatCard } from '@/components/admin/ui';
import { ActionButton } from '@/components/portal/ui';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { fullName, one } from '@/lib/portal/core';
import { KIND_LABEL, doing, kenyaTime, type ErrorRow } from '@/lib/learnerErrors';

export const dynamic = 'force-dynamic';

type Who = { id: string; first_name: string; last_name: string; email: string };
type Report = { id: string; body: string; status: string };
type Row = ErrorRow & { learner: Who | Who[] | null; complaint: Report | Report[] | null };
const DAYS = 14;

/** Problems learners hit in the learning app, sensed by the app itself (lib/learnerErrors.ts), grouped. */
export default async function IssuesPage() {
  await assertAdminPage('learning');
  const admin = createAdminClient();
  const since = new Date(new Date().getTime() - DAYS * 86400_000).toISOString();
  const { data } = await admin
    .from('app_errors')
    .select('*, learner:platform_users(id, first_name, last_name, email), complaint:complaints(id, body, status)')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(5000);
  const rows = (data ?? []) as unknown as Row[];

  // What the server itself said about a crash (same digest), shown with it.
  const serverSaid = new Map<string, string>();
  for (const r of rows) if (r.kind === 'server' && r.digest && r.message) serverSaid.set(r.digest, r.message);

  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(r.fingerprint, [...(groups.get(r.fingerprint) ?? []), r]);
  const all = [...groups.values()].map((g) => {
    const open = g.filter((r) => !r.resolved_at);
    const people = new Map<string, Who>();
    for (const r of g) {
      const w = one(r.learner);
      if (w) people.set(w.id, w);
    }
    return { g, open, latest: g[0], people: [...people.values()], blocking: g.some((r) => r.blocking), reports: g.map((r) => one(r.complaint)).filter(Boolean) as Report[] };
  });
  const open = all.filter((x) => x.open.length).sort((a, b) => Number(b.blocking) - Number(a.blocking) || b.open.length - a.open.length);
  const fixed = all.filter((x) => !x.open.length);
  const today = new Date(new Date().getTime() - 86400_000).toISOString();
  const lastDay = rows.filter((r) => r.created_at >= today);
  const affected = new Set(lastDay.map((r) => r.user_id).filter(Boolean)).size;

  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Learner issues"
        description={`Problems learners hit in the learning app in the last ${DAYS} days, sensed by the app itself and grouped. Staff are emailed about new ones every 10 minutes, and at once when a learner sends a report.`}
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Open problems" value={open.length} sublabel={`${open.filter((x) => x.blocking).length} stopped learners`} tone={open.some((x) => x.blocking) ? 'dark' : 'default'} />
        <StatCard label="Last 24 hours" value={lastDay.length} sublabel={`${affected} learner${affected === 1 ? '' : 's'} affected`} />
        <StatCard label="Reports from learners" value={all.reduce((n, x) => n + x.reports.length, 0)} sublabel="Answer them in Complaints" href="/admin/complaints" />
      </div>

      <div className="space-y-4">
        {open.map((x) => (
          <Issue key={x.latest.fingerprint} x={x} serverSaid={serverSaid} />
        ))}
        {!open.length && <EmptyState title="No open problems" text="When a learner runs into an error, it appears here." />}
      </div>

      {fixed.length > 0 && (
        <>
          <h2 className="mb-3 mt-12 font-serif text-2xl font-semibold text-ink">Marked fixed</h2>
          <div className="space-y-4 opacity-75">
            {fixed.map((x) => (
              <Issue key={x.latest.fingerprint} x={x} serverSaid={serverSaid} fixed />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Issue({ x, serverSaid, fixed }: { x: { g: Row[]; open: Row[]; latest: Row; people: Who[]; blocking: boolean; reports: Report[] }; serverSaid: Map<string, string>; fixed?: boolean }) {
  const r = x.latest;
  const first = x.g[x.g.length - 1];
  const count = fixed ? x.g.length : x.open.length;
  const server = x.g.map((e) => e.digest && e.kind !== 'server' && serverSaid.get(e.digest)).find(Boolean);
  const devices = [...new Set(x.g.map((e) => e.device).filter(Boolean))].slice(0, 4);
  return (
    <Panel
      title={`${KIND_LABEL[r.kind] ?? 'A problem'} while ${doing(r.action, r.page)}`}
      action={
        <ActionButton
          url="/api/admin/issues"
          action={fixed ? 'reopen' : 'resolve'}
          extra={{ fingerprint: r.fingerprint }}
          label={fixed ? 'Open again' : 'Mark fixed'}
          ask={fixed ? undefined : 'Mark this problem fixed? If it happens again, it comes back here and you are emailed.'}
        />
      }
    >
      <div className="flex flex-wrap gap-2">
        {x.blocking && <Badge tone="red">Stopped learners</Badge>}
        <Badge tone="amber">{`${count} time${count === 1 ? '' : 's'}`}</Badge>
        <Badge>{x.people.length ? `${x.people.length} learner${x.people.length === 1 ? '' : 's'}` : 'Not signed in'}</Badge>
        {x.reports.length > 0 && <Badge tone="dark">{`${x.reports.length} report${x.reports.length === 1 ? '' : 's'}`}</Badge>}
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-ink/50">When</dt>
        <dd className="text-ink/85">{x.g.length > 1 ? `${kenyaTime(first.created_at)} to ${kenyaTime(r.created_at)}` : kenyaTime(r.created_at)} (Kenya time)</dd>
        <dt className="text-ink/50">Page</dt>
        <dd className="break-all font-mono text-xs text-ink/85">{r.page ?? '-'}</dd>
        {r.action && (
          <>
            <dt className="text-ink/50">Request</dt>
            <dd className="break-all font-mono text-xs text-ink/85">
              {r.action}
              {r.status ? ` (HTTP ${r.status})` : ''}
            </dd>
          </>
        )}
        {r.message && (
          <>
            <dt className="text-ink/50">Error</dt>
            <dd className="break-words font-mono text-xs text-red-800">{r.message}</dd>
          </>
        )}
        {server && (
          <>
            <dt className="text-ink/50">On the server</dt>
            <dd className="break-words font-mono text-xs text-red-800">{server}</dd>
          </>
        )}
        {devices.length > 0 && (
          <>
            <dt className="text-ink/50">Devices</dt>
            <dd className="text-ink/85">{devices.join(' · ')}</dd>
          </>
        )}
        {x.people.length > 0 && (
          <>
            <dt className="text-ink/50">Learners</dt>
            <dd className="flex flex-wrap gap-x-3 gap-y-1">
              {x.people.slice(0, 12).map((p) => (
                <Link key={p.id} href={`/admin/users/${p.id}`} className="font-semibold text-tan underline-offset-2 hover:underline">
                  {fullName(p) || p.email}
                </Link>
              ))}
              {x.people.length > 12 && <span className="text-ink/50">+{x.people.length - 12} more</span>}
            </dd>
          </>
        )}
      </dl>
      {x.reports.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          {x.reports.slice(0, 5).map((c) => (
            <p key={c.id} className="rounded-xl bg-card px-4 py-2.5 text-sm text-ink/85">
              “{c.body}”{' '}
              <Link href="/admin/complaints" className="whitespace-nowrap font-semibold text-tan">
                {c.status === 'resolved' ? 'Answered' : 'Answer'} →
              </Link>
            </p>
          ))}
        </div>
      )}
    </Panel>
  );
}

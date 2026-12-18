import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { Badge, EmptyState, PageHeader, Panel, StatCard } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { FILTERS, fundingLabel, isFlagged, matches, statusOf, when, WAITING } from '@/components/admin/programme/labels';
import { pageOf } from '@/lib/admin/paging';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { marketingLeads } from '@/lib/team';
import { longDate } from '@/lib/portal/core';
import { placesUsed, programmeSettings, type ProgrammeApp } from '@/lib/programme';
import { COHORT, TIERS, tierOf } from '@/content/programme';

export const dynamic = 'force-dynamic';

/** Applications to the Jua Programme, from /apply: a clean list; each applicant opens on their own page. */
export default async function ProgrammeApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('admissions');
  const sp = await searchParams;
  const show = sp.show ?? 'waiting';
  const lead = (sp.lead ?? '').toUpperCase();
  const search = (sp.q ?? '').trim().toLowerCase();
  const admin = createAdminClient();
  const [{ data, error }, cfg, used, { data: pays }, leads] = await Promise.all([
    admin.from('programme_applications').select('*').eq('cohort', COHORT.key).order('created_at', { ascending: false }).limit(3000),
    programmeSettings(admin),
    placesUsed(admin),
    admin.from('programme_payments').select('id, application_id, amount, currency, amount_usd, method, reference, status, created_at').eq('cohort', COHORT.key).eq('status', 'pending').order('created_at'),
    marketingLeads(admin),
  ]);
  const all = (data ?? []) as ProgrammeApp[];
  const byId = new Map(all.map((a) => [a.id, a]));
  const leadName = new Map(leads.map((l) => [l.code, l.name]));
  const found = (a: ProgrammeApp) => !search || [a.name, a.email, a.phone, a.district, a.village].some((x) => (x ?? '').toLowerCase().includes(search));
  const leadOk = (a: ProgrammeApp) => !lead || (a.referral ?? '').toUpperCase() === lead;
  const { items, pager } = pageOf(
    all.filter((a) => matches(a, show) && leadOk(a) && found(a)),
    sp,
    '',
    20,
  );
  const q = (k: string, v: string) => `/admin/programme?${new URLSearchParams({ show, ...(lead ? { lead } : {}), ...(search ? { q: search } : {}), [k]: v })}`;
  const sent = all.filter((a) => a.status !== 'draft');
  const now = new Date().getTime();

  return (
    <div className="w-full max-w-6xl">
      <PageHeader
        title="Programme applications"
        description={
          <>
            {COHORT.name}, from{' '}
            <a href="/apply" target="_blank" className="text-tan underline">
              juainstitute.tech/apply
            </a>
            . Open an applicant to read their answers and decide.
          </>
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/marketing" className="rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-gold">
              Marketing team
            </Link>
            <Link href="/admin/programme/settings" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
              Links &amp; settings
            </Link>
          </div>
        }
      />
      {error && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">The applications could not be loaded. Please refresh the page.</p>}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Applications sent" value={sent.length} sublabel={`${sent.filter((a) => WAITING.includes(a.status)).length} to decide · ${sent.filter((a) => a.funding === 'aid').length} scholarship · ${sent.filter((a) => a.funding === 'self').length} paying`} tone="dark" />
        {TIERS.map((t) => (
          <StatCard key={t.key} label={t.key === 'self' ? 'Self-sponsored' : `${t.short} scholarship`} value={`${Math.max(0, cfg.places[t.key] - used[t.key])} left`} sublabel={`${used[t.key]} of ${cfg.places[t.key]} places ${t.key === 'self' ? 'paid' : 'offered or admitted'}`} />
        ))}
      </div>

      {(pays ?? []).length > 0 && (
        <Panel title={`Payments to confirm (${(pays ?? []).length})`} className="mb-6">
          <ul className="divide-y divide-border">
            {(pays ?? []).map((p) => {
              const a = byId.get(p.application_id);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="flex-1">
                    {a ? (
                      <Link href={`/admin/programme/${a.id}`} className="font-semibold text-ink hover:text-tan">
                        {a.name}
                      </Link>
                    ) : (
                      <b>—</b>
                    )}{' '}
                    · {p.method === 'momo' ? 'MTN MoMo' : p.method === 'card' ? 'Card (waiting for Paystack)' : 'M-Pesa'} <span className="font-mono">{p.reference}</span> · {p.currency} {Number(p.amount).toLocaleString('en-GB')} (US${p.amount_usd}) · {longDate(p.created_at)}
                    {a && <span className="text-ink/55"> · {a.award ? tierOf(a.award)?.short : 'self-sponsored'}</span>}
                  </span>
                  <ActionButton url="/api/admin/programme" action="payment" extra={{ payment_id: p.id, decision: 'confirm' }} label="Confirm received" ask="Have you checked that this payment arrived on the M-Pesa or MoMo statement?" />
                  <ActionButton url="/api/admin/programme" action="payment" extra={{ payment_id: p.id, decision: 'reject' }} label="Not received" ask="Mark this payment as not received?" />
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <form action="/admin/programme" className="mb-3 flex flex-wrap gap-2">
        <input type="hidden" name="show" value={show} />
        {lead && <input type="hidden" name="lead" value={lead} />}
        <input name="q" defaultValue={sp.q ?? ''} placeholder="Search by name, email, phone or place…" aria-label="Search applications" className={`${field} min-w-0 flex-1`} />
        <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Search</button>
        {search && (
          <Link href={`/admin/programme?${new URLSearchParams({ show, ...(lead ? { lead } : {}) })}`} className="self-center text-sm font-semibold text-tan">
            Clear
          </Link>
        )}
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => {
          const n = all.filter((a) => matches(a, k) && leadOk(a) && found(a)).length;
          if (!n && k !== show && !['waiting', 'all'].includes(k)) return null;
          return (
            <Link key={k} href={q('show', k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === k ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
              {l} <span className="opacity-60">{n}</span>
            </Link>
          );
        })}
      </div>
      {lead && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-card px-4 py-2.5 text-sm text-ink">
          Showing applications brought by <b>{leadName.get(lead) ?? lead}</b> ({lead}).
          <Link href={`/admin/programme?${new URLSearchParams({ show })}`} className="font-semibold text-tan">
            Show everyone
          </Link>
        </p>
      )}

      {show === 'draft' && items.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-gold/10 px-4 py-3 text-sm text-ink ring-1 ring-gold/40">
          <span className="flex-1">These people began an application but did not send it. Their answers are kept, and the reminder email tells them how to finish.</span>
          <ActionButton url="/api/admin/programme" action="remind_unfinished" label="Email a reminder to all of them" ask="Send the reminder email to everyone who hasn't finished (anyone reminded in the last 3 days is skipped)?" />
        </div>
      )}

      <ul className="space-y-2">
        {items.map((a) => {
          const st = statusOf(a.status);
          const days = Math.floor((now - new Date(a.submitted_at ?? a.created_at).getTime()) / 86_400_000);
          const by = a.referral ? (leadName.get(a.referral.toUpperCase()) ?? null) : null;
          return (
            <li key={a.id}>
              <Link href={`/admin/programme/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-white px-5 py-4 transition hover:border-gold hover:shadow-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">
                    {a.name || <span className="text-ink/50">Name not given yet</span>} <span className="font-normal text-ink/55">({a.email})</span>
                  </span>
                  <span className="mt-0.5 block text-sm text-ink/55">
                    {a.status === 'draft' ? `Started ${when(a.created_at)}` : `Sent ${when(a.submitted_at ?? a.created_at)}`}
                    {[a.village, a.district, a.country].filter(Boolean).length > 0 && ` · ${[a.village, a.district, a.country].filter(Boolean).join(', ')}`}
                    {a.status !== 'draft' && ` · ${fundingLabel(a)}`}
                    {by && ` · brought by ${by}`}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {isFlagged(a) && <Badge tone="red">⚑ Flagged</Badge>}
                  {WAITING.includes(a.status) && days >= 3 && <Badge tone="amber">{days} days waiting</Badge>}
                  {a.award && <Badge tone="dark">{tierOf(a.award)?.short}</Badge>}
                  <Badge tone={st.tone}>{st.l}</Badge>
                  <span className="text-sm font-semibold text-tan">Open →</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {!items.length && !error && <EmptyState title={search ? 'No one matches that search' : 'No applications here'} text={search ? 'Try part of their name, their email or their phone number.' : 'They arrive from juainstitute.tech/apply.'} />}
      <div className="mt-4">
        <UrlPager {...pager} noun="applications" boxed />
      </div>

      <Panel title="Tell everyone waiting when they will hear" className="mt-8">
        <p className="mb-3 text-sm text-ink/65">Emails every applicant still waiting for a decision, with the date you give.</p>
        <ActionForm url="/api/admin/programme" action="delay" submit="Send the notice" keep className="flex flex-wrap items-center gap-2">
          <input name="until" required placeholder="They'll hear by… e.g. 20 January" aria-label="They will hear by" className={`${field} w-72`} />
        </ActionForm>
      </Panel>
    </div>
  );
}

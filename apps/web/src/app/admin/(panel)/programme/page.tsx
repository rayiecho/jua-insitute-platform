import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { Badge, EmptyState, PageHeader, Panel, StatCard } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { pageOf } from '@/lib/admin/paging';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { marketingLeads } from '@/lib/team';
import { longDate } from '@/lib/portal/core';
import { placesUsed, programmeSettings, type ProgrammeApp } from '@/lib/programme';
import { ATTEND, COHORT, HOURS, SCREEN, SKILLS, SUGGESTIONS, TIERS, occupationLabel, screenLabel, tierOf } from '@/content/programme';

export const dynamic = 'force-dynamic';

const FILTERS: [string, string][] = [
  ['waiting', 'To decide'],
  ['offered', 'Offered'],
  ['admitted', 'Admitted'],
  ['awaiting_payment', 'Self: to pay'],
  ['conditional', 'On condition'],
  ['flagged', 'Flagged'],
  ['waitlisted', 'Waiting list'],
  ['declined', 'Declined'],
  ['disqualified', 'Disqualified'],
  ['not_admitted', 'Not admitted'],
  ['expired', 'Offer expired'],
  ['all', 'All sent'],
  ['draft', 'Started, not sent'],
];
const TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral' | 'dark'> = {
  received: 'amber', reviewing: 'amber', shortlisted: 'dark', conditional: 'amber', awaiting_payment: 'amber', offered: 'dark', admitted: 'green',
  waitlisted: 'neutral', declined: 'red', disqualified: 'red', not_admitted: 'neutral', withdrawn: 'neutral', expired: 'neutral',
};
const label = (s: string) => s.replace('_', ' ');
/** The steps of the form at /apply, for "stopped at". */
const FORM_STEPS = ['Your details', 'Guidance group', 'Funding', 'Quick questions', 'Your application'];
type Draft = ProgrammeApp & { draft_step?: number | null; email_verified_at?: string | null };
const lastReminder = (a: ProgrammeApp) => (a.reminders ?? []).filter((x) => x.startsWith('unfinished:')).map((x) => x.slice(11)).sort().pop();
const lbl = (list: readonly { v: string; l: string }[], v: string | null) => list.find((x) => x.v === v)?.l ?? v ?? '—';
const isFlagged = (a: ProgrammeApp) => (a.flags?.length ?? 0) > 0 || a.repeat_attempts > 0;

/** Applications to the Jua Programme, from /apply. Staff decide the award; places per tier can't be over-allocated. */
export default async function ProgrammeApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage('admissions');
  const sp = await searchParams;
  const show = sp.show ?? 'waiting';
  const route = sp.route ?? 'all';
  const lead = (sp.lead ?? '').toUpperCase();
  const admin = createAdminClient();
  const [{ data, error }, cfg, used, { data: pays }, { data: courses }, leads] = await Promise.all([
    admin.from('programme_applications').select('*').eq('cohort', COHORT.key).order('created_at', { ascending: true }).limit(3000),
    programmeSettings(admin),
    placesUsed(admin),
    admin.from('programme_payments').select('id, application_id, amount, currency, amount_usd, method, reference, status, created_at').eq('cohort', COHORT.key).eq('status', 'pending').order('created_at'),
    admin.from('courses').select('slug, title, status'),
    marketingLeads(admin),
  ]);
  const all = (data ?? []) as ProgrammeApp[];
  const byId = new Map(all.map((a) => [a.id, a]));
  const title = (slug: string) => courses?.find((c) => c.slug === slug)?.title ?? slug;
  const match = (a: ProgrammeApp, f: string) => (f === 'all' ? a.status !== 'draft' : f === 'flagged' ? isFlagged(a) && a.status !== 'draft' : f === 'waiting' ? ['received', 'reviewing', 'shortlisted'].includes(a.status) : f === 'flagged' ? isFlagged(a) : a.status === f);
  const leadName = new Map(leads.map((l) => [l.code, l.name]));
  const routeOk = (a: ProgrammeApp) => (route === 'all' || a.suggested === route) && (!lead || (a.referral ?? '').toUpperCase() === lead);
  const { items, pager } = pageOf(
    all.filter((a) => match(a, show) && routeOk(a)),
    sp,
    '',
    10,
  );
  const now = new Date().getTime();

  const signed = new Map<string, string>();
  await Promise.all(
    items.flatMap((a) =>
      [a.voice_path, a.guardian_path].filter(Boolean).map(async (p) => {
        const { data: s } = await admin.storage.from('scholarship-voice').createSignedUrl(p!, 3600);
        if (s?.signedUrl) signed.set(p!, s.signedUrl);
      }),
    ),
  );
  const q = (k: string, v: string) => `/admin/programme?${new URLSearchParams({ show, route, ...(lead ? { lead } : {}), [k]: v })}`;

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
            . Scholarship applicants are waiting for their decision by email (no time is promised). Choose the award, keep “Email the decision” ticked, and save.
          </>
        }
        action={
          <Link href="/admin/programme/settings" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
            Links &amp; settings
          </Link>
        }
      />
      {error && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">The tables are not set up yet. Run 0029 and 0030 (programme) in the Supabase SQL editor.</p>}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Applications sent" value={all.filter((a) => a.status !== 'draft').length} sublabel={`${all.filter((a) => match(a, 'waiting')).length} to decide · ${all.filter((a) => a.status === 'draft').length} started`} tone="dark" />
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
                    <b>{a?.name ?? '—'}</b> · {p.method === 'momo' ? 'MTN MoMo' : p.method === 'card' ? 'Card (waiting for Paystack)' : 'M-Pesa'} <span className="font-mono">{p.reference}</span> · {p.currency} {Number(p.amount).toLocaleString('en-GB')} (US${p.amount_usd}) · {longDate(p.created_at)}
                    {a && <span className="text-ink/55"> · {a.award ? tierOf(a.award)?.short : 'self-sponsored'}, {label(a.status)}</span>}
                  </span>
                  <ActionButton url="/api/admin/programme" action="payment" extra={{ payment_id: p.id, decision: 'confirm' }} label="Confirm received" ask="Have you checked that this payment arrived on the M-Pesa or MoMo statement?" />
                  <ActionButton url="/api/admin/programme" action="payment" extra={{ payment_id: p.id, decision: 'reject' }} label="Not received" ask="Mark this payment as not received?" />
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {show !== 'draft' && all.some((a) => a.status === 'draft') && (
        <Link href={q('show', 'draft')} className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-gold/15 px-5 py-3 text-sm text-ink ring-1 ring-gold/50 hover:bg-gold/25">
          <b>{all.filter((a) => a.status === 'draft').length} started an application but haven&apos;t sent it.</b>
          <span className="text-ink/70">See who they are and send them a reminder →</span>
        </Link>
      )}
      {show === 'draft' && (
        <Panel title="Started, not sent" className="mb-5">
          <p className="text-sm text-ink/70">These people confirmed their email and began the form, but haven&apos;t sent it. Their answers are saved: when they come back to /apply with the same email, they carry on where they stopped. The reminder email tells them exactly that.</p>
          <div className="mt-3">
            <ActionButton url="/api/admin/programme" action="remind_unfinished" label="Email a reminder to all of them" ask="Send the reminder email to everyone who hasn't finished (anyone reminded in the last 3 days is skipped)?" />
          </div>
        </Panel>
      )}

      <div className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={q('show', k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === k ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {l} <span className="opacity-60">{all.filter((a) => match(a, k) && routeOk(a)).length}</span>
          </Link>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink/55">Suggested option:</span>
        {[['all', 'Any'], ...Object.entries(SUGGESTIONS).map(([k, v]) => [k, v.title.replace(' Jua Foundation Scholarship', '')])].map(([k, l]) => (
          <Link key={k} href={q('route', k)} className={`rounded-full px-3 py-1 font-semibold ${route === k ? 'bg-gold text-ink' : 'bg-white text-ink/65 ring-1 ring-border'}`}>
            {l}
          </Link>
        ))}
        <ActionForm url="/api/admin/programme" action="delay" submit="Send delay notice" keep className="ml-auto flex flex-wrap items-center gap-2">
          <input name="until" required placeholder="They'll hear by… e.g. 20 January" aria-label="They will hear by" className={`${field} w-60 py-1.5 text-sm`} />
        </ActionForm>
      </div>

      {lead && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-card px-4 py-2.5 text-sm text-ink">
          Showing applications brought by <b>{leadName.get(lead) ?? lead}</b> ({lead}).
          <Link href={`/admin/programme?${new URLSearchParams({ show, route })}`} className="font-semibold text-tan">
            Show everyone
          </Link>
        </p>
      )}
      <div className="space-y-4">
        {items.map((a) => {
          const hours = (now - new Date(a.created_at).getTime()) / 3_600_000;
          if (a.status === 'draft') {
            const d = a as Draft;
            const step = Math.min(5, Math.max(1, d.draft_step ?? 1));
            const reminded = lastReminder(a);
            return (
              <Panel
                key={a.id}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {a.name || <span className="text-ink/50">Name not given yet</span>}
                    <Badge tone="amber">not sent</Badge>
                    {reminded && <Badge tone="neutral">reminded {longDate(reminded)}</Badge>}
                  </span>
                }
                action={<span className="text-xs text-ink/50">started {longDate(a.created_at)}</span>}
              >
                <p className="text-sm text-ink/70">
                  <a href={`mailto:${a.email}`} className="text-tan">
                    {a.email}
                  </a>
                  {a.phone && (
                    <>
                      {' · '}
                      <a href={`tel:${a.phone}`} className="text-tan">
                        {a.phone}
                      </a>
                    </>
                  )}
                  {[a.country, a.district].filter(Boolean).length > 0 && ` · ${[a.district, a.country].filter(Boolean).join(', ')}`}
                  {d.email_verified_at ? ' · email confirmed' : ' · email not confirmed'}
                </p>
                <p className="mt-2 text-sm text-ink/80">
                  Stopped at: <b className="text-ink">{FORM_STEPS[step - 1]}</b> (step {step} of 5)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionButton url="/api/admin/programme" action="remind_unfinished" extra={{ id: a.id }} label="Email a reminder" ask={`Send ${a.email} the reminder to finish their application?`} />
                  <a href={`mailto:${a.email}?subject=${encodeURIComponent('Your Jua Programme application')}`} className="rounded-full px-4 py-2 text-sm font-semibold text-tan ring-1 ring-border hover:text-ink">
                    Write your own email
                  </a>
                </div>
              </Panel>
            );
          }
          const waiting = ['received', 'reviewing', 'shortlisted'].includes(a.status);
          return (
            <Panel
              key={a.id}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {a.name}
                  <Badge tone={TONE[a.status] ?? 'neutral'}>{label(a.status)}</Badge>
                  {a.award && <Badge tone="dark">{tierOf(a.award)?.short}</Badge>}
                  {a.repeat_attempts > 0 && <Badge tone="red">Tried to apply again ×{a.repeat_attempts}</Badge>}
                  {waiting && hours > 72 && <Badge tone="amber">{Math.floor(hours / 24)} days waiting</Badge>}
                </span>
              }
              action={<span className="text-xs text-ink/50">{longDate(a.created_at)}</span>}
            >
              <p className="text-sm text-ink/70">
                <a href={`mailto:${a.email}`} className="text-tan">
                  {a.email}
                </a>
                {[a.phone, a.dob && `born ${a.dob}`, [(a as ProgrammeApp & { village?: string }).village, a.district, a.country].filter(Boolean).join(', '), occupationLabel((a as ProgrammeApp & { occupation?: string }).occupation ?? null), lbl(ATTEND, a.attend)].filter(Boolean).map((x) => ` · ${x}`).join('')}
              </p>
              <p className="mt-1 text-sm text-ink/70">
                {a.education} · computer skills: {lbl(SKILLS, a.computer_skills)} · {lbl(HOURS, a.hours)} a week · weekly class: {a.weekly_ok ? 'yes' : 'no'} · programmes: <b className="text-ink">{(a.programmes ?? []).map(title).join(' + ') || '—'}</b>
              </p>
              {(a.flags?.length ?? 0) > 0 && (
                <ul className="mt-2 space-y-1">
                  {a.flags.map((f) => (
                    <li key={f} className="rounded-lg bg-gold/15 px-3 py-1 text-sm font-semibold text-[#8a4f12]">
                      ⚑ {f}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-3 rounded-2xl bg-card p-3 text-sm sm:grid-cols-[1fr_auto]">
                <ul className="space-y-0.5 text-ink/75">
                  {SCREEN.map((s) => (
                    <li key={s.key}>
                      <span className="text-ink/45">{s.q}</span> {screenLabel(s.key, a.quick?.[s.key] ?? '')} <b className="text-ink">({cfg.points[s.key]?.[a.quick?.[s.key] ?? ''] ?? '?'})</b>
                    </li>
                  ))}
                </ul>
                <div className="sm:text-right">
                  <p className="font-serif text-3xl font-semibold text-ink">{a.points ?? '—'}</p>
                  <p className="text-xs text-ink/55">points</p>
                  <p className="mt-1 font-semibold text-ink">{SUGGESTIONS[a.suggested as keyof typeof SUGGESTIONS]?.title ?? a.suggested}</p>
                  {a.pay_plan && <p className="text-xs text-ink/55">{a.pay_plan === 'two' ? '2 instalments' : 'pays in full'}</p>}
                  <p className="text-xs text-ink/55">{(a as ProgrammeApp & { funding?: string }).funding === 'self' ? 'Chose to self-sponsor' : 'Applied for financial aid'}</p>
                </div>
              </div>
              {a.conditions?.length > 0 && (
                <p className="mt-2 text-sm">
                  On condition: {a.conditions.map((c) => (c === 'guardian' ? 'guardian consent' : '5 hours a week')).join(', ')}{' '}
                  {a.conditions_met_at ? <b className="text-emerald-700">· met {longDate(a.conditions_met_at)}</b> : <b className="text-amber">· not yet met</b>}
                  {a.guardian_path && signed.get(a.guardian_path) && (
                    <a href={signed.get(a.guardian_path)} target="_blank" className="ml-2 font-semibold text-tan underline">
                      Guardian consent ↗
                    </a>
                  )}
                </p>
              )}
              {a.essay && <p className="mt-3 whitespace-pre-line text-ink/85">{a.essay}</p>}
              {a.voice_path && signed.get(a.voice_path) && (
                <div className="mt-2">
                  <p className="text-sm text-ink/60">Voice note ({a.voice_seconds ?? '?'} s)</p>
                  <audio controls preload="none" src={signed.get(a.voice_path)} className="mt-1 w-full max-w-md" />
                </div>
              )}
              <p className="mt-2 text-xs text-ink/50">
                Signed “{a.pledge_name}” · heard via {a.heard ?? '—'}
                {a.referral ? (leadName.has(a.referral.toUpperCase()) ? ` · brought by ${leadName.get(a.referral.toUpperCase())} (${a.referral})` : ` · referral ${a.referral}`) : ''}
                {a.offer_expires_at && a.status === 'offered' ? ` · offer open until ${longDate(a.offer_expires_at)}` : ''}
              </p>

              {!['withdrawn', 'declined', 'disqualified'].includes(a.status) && (
                <div className="mt-4 rounded-2xl border border-gold/40 bg-gold/5 p-3">
                  <p className="text-sm font-semibold text-ink">
                    Programmes {(a.programmes ?? []).length ? <span className="font-normal text-ink/60">(assigned)</span> : <span className="font-normal text-red-700">· not assigned yet: needed before an award</span>}
                  </p>
                  <ActionForm url="/api/admin/programme" action="programmes" extra={{ id: a.id }} submit="Save programmes" keep className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    {(courses ?? [])
                      .filter((c) => c.status === 'live')
                      .map((c) => (
                        <label key={c.slug} className="flex items-center gap-2 text-ink/80">
                          <input type="checkbox" name={`prog.${c.slug}`} defaultChecked={(a.programmes ?? []).includes(c.slug)} className="accent-amber" /> {c.title}
                        </label>
                      ))}
                    <span className="text-xs text-ink/50">Up to 2.</span>
                  </ActionForm>
                </div>
              )}
              {a.status !== 'withdrawn' && (
                <div className="mt-4 border-t border-border pt-4">
                  <ActionForm url="/api/admin/programme" action="decide" extra={{ id: a.id }} submit="Save" keep className="grid gap-3 sm:grid-cols-[230px_220px_1fr]">
                    <select name="decision" defaultValue="note" aria-label="Decision" className={field}>
                      <option value="note">Keep as it is (note only)</option>
                      {waiting && <option value="reviewing">Reviewing</option>}
                      {waiting && <option value="shortlisted">Shortlisted</option>}
                      {!['admitted', 'awaiting_payment', 'conditional', 'not_admitted'].includes(a.status) && (
                        <>
                          <option value="full">Award: Full scholarship</option>
                          <option value="p80">Award: 80% scholarship</option>
                          <option value="p50">Award: 50% scholarship</option>
                          <option value="waitlisted">Waiting list</option>
                          <option value="declined">Declined</option>
                        </>
                      )}
                      <option value="disqualified">Disqualified</option>
                    </select>
                    <select name="reason" defaultValue="" aria-label="Reason (if disqualified)" className={field}>
                      <option value="">Reason (if disqualified)</option>
                      <option value="repeat">A repeated application</option>
                      <option value="unverified">Information that could not be verified</option>
                    </select>
                    <input name="note" aria-label="Staff note" placeholder="Staff note (the applicant does not see it)" defaultValue={a.note ?? ''} className={field} />
                    <div className="flex flex-wrap gap-5 text-sm text-ink/75 sm:col-span-3">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" name="verify_call" defaultChecked={a.verify_call} className="accent-amber" /> Verification call done (needed for a Full scholarship)
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" name="email" defaultChecked className="accent-amber" /> Email the decision
                      </label>
                    </div>
                  </ActionForm>
                </div>
              )}
            </Panel>
          );
        })}
        {!items.length && !error && <EmptyState title="No applications here" text="They arrive from juainstitute.tech/apply." />}
      </div>
      <UrlPager {...pager} noun="applications" boxed />
    </div>
  );
}

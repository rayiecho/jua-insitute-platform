import Link from 'next/link';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { AID_KINDS, FEES_FROM, FREE_WEEKS, feeSettings, kes, usd, type Award } from '@/lib/fees';
import { paystackReady } from '@/lib/paystack';
import { longDate } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

const TABS = [
  { key: 'submitted', label: 'Waiting' },
  { key: 'awarded', label: 'Awarded' },
  { key: 'declined', label: 'Declined' },
];
const Q: Record<string, string> = { situation: 'Now', income: 'Home income a month', where: 'Learns', device: 'Device', phone: 'Phone', need: 'Why they need support', goal: 'How the course will help' };

/** Fees, scholarships and data support: settings, and every application. */
export default async function AidAdminPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await assertAdminPage();
  const show = (await searchParams).show ?? 'submitted';
  const admin = createAdminClient();
  const [s, apps, { data: gifts }] = await Promise.all([
    feeSettings(admin),
    admin.from('aid_applications').select('id, kind, status, answers, award, note, created_at, decided_at, decided_by, learner:platform_users(id, first_name, last_name, email), course:courses(title)').neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(300),
    admin.from('checkouts').select('reference, purpose, amount_minor, currency, status, donor_name, created_at, paid_at').eq('status', 'paid').order('paid_at', { ascending: false }).limit(20),
  ]);
  const ready = !apps.error;
  const list = (apps.data ?? []).filter((a) => a.status === show);
  const count = (k: string) => (apps.data ?? []).filter((a) => a.status === k).length;
  const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? (v[0] ?? null) : v);

  return (
    <div className="w-full max-w-5xl space-y-6">
      <PageHeader title="Financial aid & fees" description={`Each course costs ${usd(s.fee_usd)}. Week ${FREE_WEEKS} is free; after it the fee must be covered. Learners enrolled before ${longDate(FEES_FROM)} keep their courses free.`} />
      {!ready && <p className="rounded-2xl bg-gold/15 px-4 py-3 text-sm text-ink">Run the SQL file 0025_fees_and_aid.sql in Supabase to open fees and financial aid. Until then nothing is charged or locked.</p>}
      <p className={`rounded-2xl px-4 py-3 text-sm ${paystackReady() ? 'bg-emerald-50 text-emerald-800' : 'bg-gold/15 text-ink'}`}>
        {paystackReady() ? 'Online payments (Paystack: M-Pesa, bank and card) are on.' : 'Online payments are off until the Paystack secret key is set in Cloudflare (PAYSTACK_SECRET_KEY). Learners are told they can pay at the hub meanwhile.'}
      </p>

      <Panel title="Fees and award amounts">
        <ActionForm url="/api/admin/portal" action="fee_settings" submit="Save" keep>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Course fee (US$)">
              <input name="fee_usd" type="number" min={1} defaultValue={s.fee_usd} className={field} />
            </Field>
            <Field label="Shillings per US$1">
              <input name="usd_to_kes" type="number" min={1} defaultValue={s.usd_to_kes} className={field} />
            </Field>
            <Field label="Partial scholarship: % of tuition">
              <input name="partial_pct" type="number" min={0} max={100} defaultValue={s.partial_pct} className={field} />
            </Field>
            <Field label="Data stipend (KSh a month)">
              <input name="data_stipend_kes" type="number" min={0} defaultValue={s.data_stipend_kes} className={field} />
            </Field>
            <Field label="Full scholarship stipend (KSh a month)">
              <input name="full_stipend_kes" type="number" min={0} defaultValue={s.full_stipend_kes} className={field} />
            </Field>
            <Field label="Full scholarship transport (KSh a month)">
              <input name="transport_kes" type="number" min={0} defaultValue={s.transport_kes} className={field} />
            </Field>
          </div>
          <p className="text-xs text-ink/55">
            Partial: {s.partial_pct}% of tuition ({usd((s.fee_usd * s.partial_pct) / 100)}), learner pays {usd(s.fee_usd - (s.fee_usd * s.partial_pct) / 100)}, plus {s.data_stipend_kes ? `${kes(s.data_stipend_kes)} data a month` : 'a data stipend (set the amount)'}. Full: all tuition,{' '}
            {s.transport_kes ? `${kes(s.transport_kes)} transport` : 'transport (set the amount)'} and {s.full_stipend_kes ? `${kes(s.full_stipend_kes)} stipend` : 'a stipend (set the amount)'} a month.
          </p>
        </ActionForm>
      </Panel>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/aid?show=${t.key}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === t.key ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
            {t.label} <span className="opacity-60">{count(t.key)}</span>
          </Link>
        ))}
      </div>
      {!list.length && <EmptyState title="Nothing here" text="Applications appear here when learners apply from Fees & financial aid." />}
      {list.map((a) => {
        const who = one(a.learner as unknown as { id: string; first_name: string; last_name: string; email: string } | null);
        const course = one(a.course as unknown as { title: string } | null)?.title;
        const answers = (a.answers ?? {}) as Record<string, string>;
        const award = a.award as Award | null;
        return (
          <Panel key={a.id} title={`${who ? `${who.first_name} ${who.last_name}`.trim() || who.email : 'Learner'}: ${AID_KINDS[a.kind as keyof typeof AID_KINDS]?.title ?? a.kind}`} action={<span className="text-xs text-ink/50">{longDate(a.created_at)}</span>}>
            <p className="text-sm text-ink/60">
              {course} · {who?.email}
              {who && (
                <>
                  {' · '}
                  <Link href={`/admin/users/${who.id}`} className="font-semibold text-tan">
                    Their progress →
                  </Link>
                </>
              )}
            </p>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {Object.entries(Q).map(([k, label]) =>
                answers[k] ? (
                  <div key={k} className={k === 'need' || k === 'goal' ? 'sm:col-span-2' : ''}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">{label}</dt>
                    <dd className="whitespace-pre-line text-ink">{answers[k]}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            {a.status === 'awarded' && award && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                Awarded {AID_KINDS[award.kind].title.toLowerCase()}: {award.tuition_pct}% of tuition
                {award.data_stipend_kes ? `, data ${kes(award.data_stipend_kes)}/month` : ''}
                {award.transport_kes ? `, transport ${kes(award.transport_kes)}/month` : ''}
                {award.stipend_kes ? `, stipend ${kes(award.stipend_kes)}/month` : ''} · by {a.decided_by} on {a.decided_at ? longDate(a.decided_at) : ''}
              </p>
            )}
            {a.status === 'declined' && <p className="mt-3 rounded-xl bg-card px-3 py-2 text-sm text-ink/70">Declined{a.note ? `: ${a.note}` : ''}</p>}
            {a.status === 'submitted' && (
              <div className="mt-4 border-t border-border pt-4">
                <ActionForm url="/api/admin/portal" action="aid_decide" extra={{ id: a.id, decision: 'award' }} submit="Award">
                  <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
                    <Field label="Award">
                      <select name="kind" defaultValue={a.kind} className={field}>
                        {Object.entries(AID_KINDS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.title}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Note (optional)">
                      <input name="note" maxLength={1000} className={field} />
                    </Field>
                  </div>
                </ActionForm>
                <div className="mt-2">
                  <ActionForm url="/api/admin/portal" action="aid_decide" extra={{ id: a.id, decision: 'decline' }} submit="Decline">
                    <Field label="Reason for the learner (optional)">
                      <input name="note" maxLength={1000} className={field} placeholder="For example: we have no more places this month." />
                    </Field>
                  </ActionForm>
                </div>
              </div>
            )}
          </Panel>
        );
      })}

      <Panel title="Recent online payments">
        {gifts?.length ? (
          <ul className="divide-y divide-border text-sm">
            {gifts.map((g) => (
              <li key={g.reference} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  {g.purpose === 'donation' ? `Headquarters gift${g.donor_name ? ` from ${g.donor_name}` : ''}` : 'Tuition'} · {g.currency === 'KES' ? kes(g.amount_minor / 100) : usd(g.amount_minor / 100)}
                </span>
                <span className="text-ink/50">{g.paid_at ? longDate(g.paid_at) : ''}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink/55">No online payments yet.</p>
        )}
      </Panel>
    </div>
  );
}

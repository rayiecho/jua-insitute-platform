import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { dueOf, kesOf, offerUrl, type ProgrammeApp } from '@/lib/programme';
import { COHORT, tierOf } from '@/content/programme';
import { dayLabel } from '@/lib/cohort';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Fees & access · Jua' };

/** Fees & access: the learner's programme fee, what is paid, and the second instalment if they chose two. */
export default async function AccessPage() {
  const { admin, learner } = await portalLearner('/dashboard/access');
  const { data } = await admin.from('programme_applications').select('*').eq('user_id', learner.id).eq('status', 'admitted').order('created_at', { ascending: false }).limit(1).maybeSingle();
  const app = data as ProgrammeApp | null;
  if (!app)
    return (
      <div className="max-w-3xl">
        <h1 className="font-serif text-3xl font-semibold text-ink">Fees & access</h1>
        <p className="mt-4 rounded-3xl bg-card p-6 text-ink/70">Your access is set up by the Jua team. If something looks wrong, write to us from Support.</p>
      </div>
    );
  const due = await dueOf(admin, app);
  const tier = tierOf(due.tier);
  const [paidKes, leftKes, nextKes] = await Promise.all([kesOf(admin, due.paid), kesOf(admin, due.left), kesOf(admin, due.next)]);
  const { data: pays } = await admin.from('programme_payments').select('id, amount_usd, method, status, created_at').eq('application_id', app.id).order('created_at', { ascending: false });
  const second = due.two && due.paid >= 24.99;
  const rows: [string, string][] = [
    ['Your place', `${COHORT.name}, ${COHORT.datesLabel}`],
    ['Your award', tier?.name ?? 'Self-sponsored'],
    ['Programme fee', 'US$50'],
    ['You pay', due.price ? `US$${due.price}${due.two ? ', in 2 instalments of US$25' : ''}` : 'Nothing: your scholarship covers the full fee'],
    ...(due.price ? ([['Paid so far', `US$${due.paid} (about ${paidKes})`]] as [string, string][]) : []),
  ];
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Fees & access</h1>
        <p className="mt-1 text-ink/60">Your place in the Jua Programme and your programme fee.</p>
      </div>

      <section className="rounded-3xl bg-ink p-6 text-white">
        {due.left <= 0.01 ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">All set</p>
            <p className="mt-1 font-serif text-2xl font-semibold">{due.price ? 'Your fee is fully paid.' : 'Your fee is fully covered.'}</p>
            <p className="mt-1 text-white/70">Every week of your programmes opens on schedule. Nothing more to pay.</p>
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{second ? 'Second instalment' : 'To pay'}</p>
            <p className="mt-1 font-serif text-2xl font-semibold">
              US${due.next} <span className="text-lg font-normal text-white/70">(about {nextKes})</span>
            </p>
            <p className="mt-1 text-white/70">
              {second ? `Due on ${dayLabel(COHORT.secondDueAt)}. It opens weeks 6 to 8, with 5 days of grace.` : `US$${due.left} left in total (about ${leftKes}).`}
              {due.pending ? ' We are checking a payment you sent.' : ''}
            </p>
            <a href={offerUrl(app.token)} className="mt-4 inline-block rounded-full bg-gold px-6 py-2.5 font-semibold text-ink">
              Pay by M-Pesa, MoMo or card
            </a>
          </>
        )}
      </section>

      <section className="rounded-3xl border border-border bg-white">
        <dl className="divide-y divide-border">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-wrap gap-2 px-6 py-3">
              <dt className="w-40 text-sm font-semibold text-ink/60">{k}</dt>
              <dd className="flex-1 text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!!pays?.length && (
        <section>
          <h2 className="font-serif text-xl font-semibold text-ink">Payments</h2>
          <ul className="mt-3 space-y-2">
            {pays.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm">
                <span className="font-semibold text-ink">US${Number(p.amount_usd)}</span>
                <span className="flex-1 text-ink/60">
                  {p.method === 'mpesa' ? 'M-Pesa' : p.method === 'momo' ? 'MTN MoMo' : 'Card'} · {dayLabel(p.created_at)}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700' : p.status === 'pending' ? 'bg-gold/20 text-[#8a4f12]' : 'bg-red-50 text-red-700'}`}>
                  {p.status === 'confirmed' ? 'Confirmed' : p.status === 'pending' ? 'Being checked' : 'Not confirmed'}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink/55">
            Receipts and your admission letter are in{' '}
            <Link href="/dashboard/documents" className="font-semibold text-tan hover:text-ink">
              Documents
            </Link>
            .
          </p>
        </section>
      )}
    </div>
  );
}

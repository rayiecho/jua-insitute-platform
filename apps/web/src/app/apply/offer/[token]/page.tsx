import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { OfferActions } from '@/components/programme/OfferActions';
import { createAdminClient } from '@/lib/supabase/admin';
import { accessSettings } from '@/lib/access';
import { paystackReady } from '@/lib/paystack';
import { longDate } from '@/lib/portal/core';
import { dueOf, loadApp } from '@/lib/programme';
import { COHORT, tierOf } from '@/content/programme';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My admission · Jua Programme', robots: { index: false } };

const STATUS: Record<string, string> = {
  received: "Admitted. We'll email your scholarship decision once we've reviewed your application.",
  reviewing: "Admitted. We'll email your scholarship decision once we've reviewed your application.",
  shortlisted: "Admitted. We'll email your scholarship decision once we've reviewed your application.",
  waitlisted: `You are on the waiting list for ${COHORT.name}.`,
  declined: `We are not able to offer you a place in ${COHORT.name}.`,
  disqualified: 'This application has been disqualified.',
  not_admitted: `This application was not admitted to ${COHORT.name}.`,
  expired: 'This offer has expired. Please write to info@juainstitute.tech.',
  withdrawn: 'This application has been withdrawn.',
};

/** The applicant's own page, from the link in their emails: complete conditions, accept, pay, open the letter. */
export default async function OfferPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ref?: string }> }) {
  const { token } = await params;
  const { ref } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(token)) notFound();
  const admin = createAdminClient();
  const app = await loadApp(admin, { token });
  if (!app) notFound();
  const [due, s, { data: pays }] = await Promise.all([dueOf(admin, app), accessSettings(admin), admin.from('programme_payments').select('amount, currency, method, reference, status, created_at').eq('application_id', app.id).order('created_at')]);
  const tier = tierOf(app.award);
  const canPay = ['awaiting_payment', 'admitted'].includes(app.status) || (app.status === 'offered' && app.award !== 'full');
  const payDetails = { paybill: s.mpesa_paybill, account: s.mpesa_account, till: s.mpesa_till, mpesaName: s.mpesa_name, momo: s.momo_number, momoName: s.momo_name };

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-card">
        <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-tan">Jua Programme · {COHORT.name}</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">Hello {app.name.split(/\s+/)[0]}</h1>
          <div className="mt-8 space-y-5 rounded-[2rem] border border-border bg-white p-6 sm:p-8">
            {app.status === 'admitted' && <p className="text-lg font-semibold text-emerald-800">Your place is confirmed. Welcome to the Jua Programme!</p>}
            {app.status === 'offered' && tier && (
              <p className="text-lg text-ink">
                You&apos;ve been admitted with a <b>{tier.name}</b>.{' '}
                {app.offer_expires_at && (
                  <>
                    Please {app.award === 'full' ? 'accept your place' : 'accept your place and pay'} by <b>{longDate(app.offer_expires_at)}</b>.
                  </>
                )}
              </p>
            )}
            {app.status === 'awaiting_payment' && <p className="text-lg text-ink">You are admitted as a self-sponsored learner. Pay below to confirm your place: your admission letter and platform access are given as soon as your payment is confirmed.</p>}
            {app.status === 'conditional' && <p className="text-lg text-ink">You&apos;re nearly there! Complete the step below to finish your admission.</p>}
            {STATUS[app.status] && <p className="text-lg text-ink">{STATUS[app.status]}</p>}

            {['offered', 'admitted'].includes(app.status) && (
              <p className="flex flex-wrap gap-3">
                <a href={`/apply/letter/${app.token}`} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Open my admission letter
                </a>
                {app.status === 'admitted' && (
                  <a href="/login" className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink">
                    Sign in to the learning platform
                  </a>
                )}
              </p>
            )}

            <OfferActions
              token={app.token}
              status={app.status}
              award={app.award}
              conditions={app.status === 'conditional' ? app.conditions : []}
              canPay={canPay && due.next > 0}
              next={due.next}
              nextKes={Math.ceil(due.next * s.usd_to_kes)}
              nextRwf={Math.ceil(due.next * s.usd_to_rwf)}
              left={due.left}
              card={paystackReady()}
              pay={payDetails}
              cardRef={ref ?? null}
            />

            {(pays ?? []).length > 0 && (
              <div className="border-t border-border pt-4 text-sm">
                <p className="font-semibold text-ink">Your payments</p>
                <ul className="mt-2 space-y-1 text-ink/75">
                  {(pays ?? []).map((p) => (
                    <li key={p.reference}>
                      {longDate(p.created_at)} · {p.currency} {Number(p.amount).toLocaleString('en-GB')} · {p.method === 'card' ? 'Card' : p.method === 'momo' ? 'MTN MoMo' : 'M-Pesa'} {p.reference} ·{' '}
                      <b className={p.status === 'confirmed' ? 'text-emerald-700' : p.status === 'rejected' ? 'text-red-700' : 'text-amber'}>{p.status === 'pending' ? 'being checked' : p.status}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p className="mt-6 text-sm text-ink/60">Questions? Write to info@juainstitute.tech. Keep this page private: the link is only for you.</p>
        </section>
      </main>
    </>
  );
}

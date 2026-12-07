import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { isAdmin } from '@/lib/auth/guards';
import { oldProgramIds } from '@/lib/courses/old';
import { kes, loadAccess, localPrices, nextAmountUsd, rwf, usd, type CourseAccess } from '@/lib/access';
import { tierName, tierShort } from '@/lib/access/scholarships';
import { settleCheckout, settleOpen } from '@/lib/checkout';
import { paystackReady } from '@/lib/paystack';
import { learnerCode } from '@/lib/access/money';
import { T } from '@/content/access-text';
import { GetAccessOptions, covered, day } from '@/components/access/GetAccess';
import { AcceptAward, PaySection, WithdrawApplication } from '@/components/access/AccessActions';

export const dynamic = 'force-dynamic';

/** The Jua fee (one fee, every course): what is free, what happens after week 2, and what the learner can do about it. */
export default async function AccessPage({ searchParams }: { searchParams: Promise<{ ref?: string; course?: string; plan?: string }> }) {
  const { admin, learner, user } = await portalLearner('/dashboard/access');
  const sp = await searchParams;
  const back = sp.ref ? await settleCheckout(admin, sp.ref).catch(() => 'unknown' as const) : null;
  await settleOpen(admin, learner.id).catch(() => undefined);
  const [{ data: enr }, old] = await Promise.all([admin.from('enrollments').select('course_id').eq('user_id', learner.id).order('enrolled_at', { ascending: false }), oldProgramIds(admin)]);
  const ids = (enr ?? []).map((e) => e.course_id).filter((id) => !old.has(id));
  const list = await Promise.all(ids.map((id) => loadAccess(admin, learner.id, id, { staff: isAdmin(user.email) })));
  const focus = list.find((a) => a.course.id === sp.course || a.course.slug === sp.course);
  const shown = focus ? [focus, ...list.filter((a) => a !== focus)] : list;
  const code = list.some((a) => a.ready) ? await learnerCode(admin, learner.id).catch(() => null) : null;
  const online = paystackReady();

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">My course access</h1>
      <p className="mt-1 text-ink/65">
        {T.welcome} {T.oneFee} A {T.scholarshipName} can cover all, 80% or 50% of it.
      </p>
      {back === 'paid' && <p className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-800">Payment received. Thank you! {T.pay.receipt}</p>}
      {back === 'pending' && <p className="mt-5 rounded-2xl bg-gold/15 px-4 py-3 text-ink">We are waiting for the payment to be confirmed. If you paid by M-Pesa, this can take a minute: refresh this page shortly.</p>}
      {back === 'failed' && <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-red-800">The payment did not go through. You were not charged. You can try again below.</p>}
      {!list.length && <p className="mt-8 text-ink/60">Join a course first, from the Course library.</p>}
      {list.length > 0 && !list[0].ready && <p className="mt-5 rounded-2xl bg-gold/15 px-4 py-3 text-ink">Scholarships and payments open very soon. Your first 2 weeks are open now.</p>}

      <div className="mt-6 space-y-6">
        {shown[0] && <CourseCard a={shown[0]} open plan={sp.plan === 'parts' ? 'parts' : 'full'} online={online} courses={list.map((x) => ({ title: x.course.title, gate: x.status === 'free_only' ? x.gateOpensAt : null }))} />}
      </div>

      {code && (
        <section className="mt-8 rounded-3xl bg-card p-5">
          <h2 className="font-semibold text-ink">Your referral code</h2>
          <p className="mt-1 text-sm text-ink/70">Share it with friends who want to learn with Jua.</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-wider text-ink">{code}</p>
        </section>
      )}
    </div>
  );
}

function StatusPill({ a }: { a: CourseAccess }) {
  const [label, tone] =
    a.status === 'staff'
      ? ['Staff: free', 'bg-emerald-50 text-emerald-800']
      : a.status === 'hub'
        ? ['Hub learner: full access', 'bg-emerald-50 text-emerald-800']
        : a.status === 'scholar_full'
          ? [T.foundingScholar, 'bg-gold text-ink']
          : a.status === 'scholar_partial'
            ? [a.remainingUsd > 0.01 ? `Scholarship · ${usd(a.remainingUsd)} to pay` : 'Scholarship · all paid', 'bg-gold/25 text-ink']
            : a.status === 'paid'
              ? ['Paid in full', 'bg-emerald-50 text-emerald-800']
              : a.status === 'paying'
                ? [`${usd(a.remainingUsd)} left to pay`, 'bg-gold/25 text-ink']
                : ['Free weeks', 'bg-card text-ink'];
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>{label}</span>;
}

function CourseCard({ a, open, plan, online, courses }: { a: CourseAccess; open: boolean; plan: 'full' | 'parts'; online: boolean; courses: { title: string; gate: number | null }[] }) {
  const app = a.application;
  const st = app?.status ?? 'none';
  const due = nextAmountUsd(a, plan);
  const instr = { mpesa: { paybill: a.settings.mpesa_paybill, account: a.settings.mpesa_account, till: a.settings.mpesa_till, name: a.settings.mpesa_name }, momo: { number: a.settings.momo_number, name: a.settings.momo_name } };
  return (
    <article id={a.course.slug} className={`scroll-mt-24 rounded-3xl border bg-white p-5 sm:p-6 ${open ? 'border-gold ring-2 ring-gold/30' : 'border-border'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-ink">Your Jua fee</h2>
          <p className="text-sm text-ink/55">{localPrices(a.priceUsd, a.settings)} · one fee for every course</p>
          <p className="mt-1 text-sm text-ink/70">Studying: {courses.map((c) => c.title).join(', ')}</p>
        </div>
        <StatusPill a={a} />
      </div>

      {/* 1. What is free */}
      {a.status === 'free_only' && (
        <p className="mt-4 rounded-2xl bg-gold/10 px-4 py-3 text-ink">
          {a.freeDaysLeft > 0 ? `Weeks 1 and 2 are free. Week 3 opens on ${day(a.gateOpensAt)} (${a.freeDaysLeft} ${a.freeDaysLeft === 1 ? 'day' : 'days'} from now).` : T.freeOver}
        </p>
      )}

      {/* 2. The scholarship */}
      <div className="mt-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-tan">{T.scholarshipName}</h3>
        <p className="mt-1 font-semibold text-ink">Application: {T.status[st] ?? st}</p>
        {st === 'draft' && (
          <Link href={`/dashboard/access/apply?course=${a.course.id}`} className="mt-2 inline-block rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink">
            Finish my application
          </Link>
        )}
        {(st === 'submitted' || st === 'under_review') && (
          <div className="mt-2 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
            <p>We are reviewing your application for a {tierName(app?.tier_requested)}. {a.status === 'free_only' ? T.gateReview : ''}</p>
            <div className="mt-2">
              <WithdrawApplication courseId={a.course.id} />
            </div>
          </div>
        )}
        {st === 'waitlisted' && <p className="mt-2 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">{T.allTaken} You can also continue by paying.</p>}
        {st === 'awarded' && app && (
          <div className="mt-2 rounded-2xl bg-gold/15 p-4">
            <p className="font-semibold text-ink">{T.awardTitle(tierShort(app.tier_awarded), a.course.title)}</p>
            <p className="mt-1 text-sm text-ink/75">{T.awardAccept(a.settings.offer_accept_days)} Accept by {app.offer_expires_at ? day(new Date(app.offer_expires_at).getTime()) : 'soon'}.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <AcceptAward courseId={a.course.id} />
              <Link href={`/document/award/${app.id}`} className="text-sm font-semibold text-tan underline">
                Open my award letter
              </Link>
            </div>
          </div>
        )}
        {st === 'accepted' && app && (
          <div className="mt-2 rounded-2xl bg-gold/15 p-4 text-sm text-ink">
            <p className="font-semibold">You hold a {tierName(app.tier_awarded)}{app.tier_awarded === 'full' ? `. You are a ${T.foundingScholar}!` : '.'}</p>
            <p className="mt-1 text-ink/75">{T.keepRule(a.settings.scholar_week_deadline_weeks)}</p>
            <Link href={`/document/award/${app.id}`} className="mt-2 inline-block font-semibold text-tan underline">
              Open my award letter
            </Link>
          </div>
        )}
        {st === 'declined' && <p className="mt-2 rounded-2xl bg-card p-4 text-sm text-ink/80">{T.declined}</p>}
        {st === 'expired' && <p className="mt-2 rounded-2xl bg-card p-4 text-sm text-ink/80">{T.expired}</p>}
        {st === 'paused' && <p className="mt-2 rounded-2xl bg-card p-4 text-sm text-ink/80">{T.paused}</p>}
      </div>

      {/* 3. What they can do */}
      {!covered(a) && a.ready && (
        <div className="mt-6 border-t border-border pt-5">
          {(st === 'none' || st === 'withdrawn' || st === 'declined' || st === 'expired') && a.status === 'free_only' && (
            <>
              <h3 className="mb-3 font-semibold text-ink">{T.getAccessTitle(a.gateWeek)}</h3>
              <GetAccessOptions a={a} />
            </>
          )}
          <div id="pay" className="mt-5 scroll-mt-24">
            <h3 className="font-semibold text-ink">{T.pay.title}</h3>
            {a.paidUsd > 0 && <p className="mt-1 text-sm text-ink/70">You have paid {usd(Math.round(a.paidUsd * 100) / 100)} of {usd(a.owedUsd)}.</p>}
            <PaySection
              courseId={a.course.id}
              plan={plan}
              parts={a.blocks.length}
              dueUsd={due}
              dueKes={kes(due * a.settings.usd_to_kes)}
              dueRwf={rwf(due * a.settings.usd_to_rwf)}
              kesAmount={Math.round(due * a.settings.usd_to_kes)}
              rwfAmount={Math.round(due * a.settings.usd_to_rwf)}
              pending={a.pendingManual}
              instructions={instr}
              online={online}
              blocks={a.blocks.map((b) => ({ from: b.fromWeek, to: b.toWeek, amount: b.amountUsd, paid: b.paid, due: day(b.dueAt) }))}
            />
          </div>
        </div>
      )}
      {covered(a) && a.status !== 'staff' && a.status !== 'hub' && <p className="mt-5 text-emerald-800">{T.pay.paidAll}</p>}
    </article>
  );
}

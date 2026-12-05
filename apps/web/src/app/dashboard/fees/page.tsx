import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { isAdmin } from '@/lib/auth/guards';
import { oldProgramIds } from '@/lib/courses/old';
import { AID_KINDS, FREE_WEEKS, courseFee, kes, usd, type CourseFee } from '@/lib/fees';
import { settleCheckout, settleOpen } from '@/lib/checkout';
import { paystackReady } from '@/lib/paystack';
import { AidForm, ChooseSelf, PayButtons, WithdrawAid } from '@/components/portal/FeeActions';

export const dynamic = 'force-dynamic';

/** Each course's fee, and how the learner covers it: paying, or financial aid. */
export default async function FeesPage({ searchParams }: { searchParams: Promise<{ ref?: string; course?: string }> }) {
  const { admin, learner, user } = await portalLearner('/dashboard/fees');
  const sp = await searchParams;
  // Back from Paystack: check the payment now, then any other open one.
  const back = sp.ref ? await settleCheckout(admin, sp.ref).catch(() => 'unknown' as const) : null;
  await settleOpen(admin, learner.id).catch(() => undefined);

  const [{ data: enr }, old] = await Promise.all([admin.from('enrollments').select('course_id, course:courses(title, slug)').eq('user_id', learner.id).order('enrolled_at', { ascending: false }), oldProgramIds(admin)]);
  const courses = (enr ?? []).filter((e) => !old.has(e.course_id)).map((e) => ({ id: e.course_id, ...((Array.isArray(e.course) ? e.course[0] : e.course) as { title: string; slug: string }) }));
  const fees = await Promise.all(courses.map(async (c) => ({ c, f: await courseFee(admin, learner.id, c.id, { staff: isAdmin(user.email) }) })));
  const online = paystackReady();
  const ready = fees.every(({ f }) => f.ready);

  return (
    <div className="max-w-4xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Fees &amp; financial aid</h1>
      <p className="mt-1 max-w-2xl text-ink/65">
        Each course is {usd(fees[0]?.f.feeUsd ?? 50)} (about {kes((fees[0]?.f.feeUsd ?? 50) * (fees[0]?.f.settings.usd_to_kes ?? 130))}). Week {FREE_WEEKS} is free for everyone. To carry on after it, pay yourself or apply for a scholarship.{' '}
        <Link href="/financial-aid" className="font-semibold text-tan underline">
          How financial aid works
        </Link>
      </p>
      {back === 'paid' && <p className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-800">Payment received. Thank you! Your receipt is in Documents &amp; certificates.</p>}
      {back === 'pending' && <p className="mt-5 rounded-2xl bg-gold/15 px-4 py-3 text-ink">We are waiting for Paystack to confirm your payment. If you paid by M-Pesa, this can take a minute: refresh this page shortly.</p>}
      {back === 'failed' && <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-red-800">The payment did not go through. You were not charged. You can try again below.</p>}
      {!ready && <p className="mt-5 rounded-2xl bg-gold/15 px-4 py-3 text-ink">Fees and financial aid open very soon. Until then, keep learning: nothing is locked.</p>}
      {!courses.length && <p className="mt-8 text-ink/60">Join a course first, from the Course library.</p>}

      <div className="mt-8 space-y-5">
        {fees.map(({ c, f }) => (
          <article key={c.id} id={c.slug} className={`scroll-mt-24 rounded-3xl border bg-white p-6 ${sp.course === c.slug || sp.course === c.id ? 'border-gold ring-2 ring-gold/40' : 'border-border'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">{c.title}</h2>
                <p className="text-sm text-ink/55">Tuition {usd(f.feeUsd)}</p>
              </div>
              <Status f={f} />
            </div>
            <Body c={c} f={f} online={online} />
          </article>
        ))}
      </div>
    </div>
  );
}

function Status({ f }: { f: CourseFee }) {
  const [label, tone] = f.exempt
    ? [f.why === 'early' ? 'Free for you' : 'Free', 'bg-emerald-50 text-emerald-800']
    : f.covered
      ? ['Fully paid', 'bg-emerald-50 text-emerald-800']
      : f.application?.status === 'submitted'
        ? ['Aid under review', 'bg-blue-50 text-blue-800']
        : f.application?.status === 'awarded'
          ? [`Scholarship · ${usd(f.remainingUsd)} to pay`, 'bg-gold/20 text-ink']
          : [`${usd(f.remainingUsd)} to pay`, 'bg-gold/20 text-ink'];
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>{label}</span>;
}

function Body({ c, f, online }: { c: { id: string; title: string; slug: string }; f: CourseFee; online: boolean }) {
  const toKes = (u: number) => kes(u * f.settings.usd_to_kes);
  if (f.exempt) return <p className="mt-3 text-ink/70">{f.why === 'early' ? 'You joined this course before fees began, so it stays free for you, certificate included.' : 'Staff accounts are not charged.'}</p>;
  const a = f.application;
  return (
    <div className="mt-4 space-y-4">
      {a?.status === 'awarded' && a.award && (
        <div className="rounded-2xl bg-gold/10 p-4">
          <p className="font-semibold text-ink">
            🎉 You were awarded a {AID_KINDS[a.award.kind].title.toLowerCase()}
            {a.award.tuition_pct ? `: ${a.award.tuition_pct}% of tuition (${usd(f.feeUsd - f.dueUsd)})` : ''}.
          </p>
          <ul className="mt-2 space-y-0.5 text-sm text-ink/75">
            {a.award.data_stipend_kes > 0 && <li>Data stipend: {kes(a.award.data_stipend_kes)} a month</li>}
            {a.award.transport_kes > 0 && <li>Transport to the hub: {kes(a.award.transport_kes)} a month</li>}
            {a.award.stipend_kes > 0 && <li>Stipend: {kes(a.award.stipend_kes)} a month</li>}
          </ul>
          <Link href={`/document/award/${a.id}`} className="mt-3 inline-block font-semibold text-tan underline">
            Open my award letter
          </Link>
        </div>
      )}
      {a?.status === 'submitted' && (
        <div className="rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
          <p className="font-semibold">Your {AID_KINDS[a.kind].title.toLowerCase()} application is being reviewed.</p>
          <p className="mt-1">Week 1 stays open while you wait. We will send you a notification when it is decided.</p>
          <div className="mt-2">
            <WithdrawAid id={a.id} />
          </div>
        </div>
      )}
      {a?.status === 'declined' && (
        <div className="rounded-2xl bg-card p-4 text-sm text-ink/75">
          <p className="font-semibold text-ink">Your financial aid application was not successful this time.</p>
          {a.note && <p className="mt-1">{a.note}</p>}
        </div>
      )}
      {!f.covered && (
        <>
          <p className="text-ink/75">
            {f.paidUsd > 0 ? `You have paid ${usd(f.paidUsd)}. ` : ''}
            {f.remainingUsd < f.feeUsd ? 'Still to pay' : 'To pay'}: <b className="text-ink">{usd(f.remainingUsd)}</b> (about {toKes(f.remainingUsd)}). Pay it to carry on after week 1 and to get your certificate.
          </p>
          <PayButtons courseId={c.id} kesLabel={toKes(f.remainingUsd)} usdLabel={usd(f.remainingUsd)} online={online} />
          {(!a || a.status === 'declined') && (
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <p className="w-full text-sm text-ink/65">Can&apos;t pay it all? A scholarship can cover 80% or all of it.</p>
              <AidForm courseId={c.id} courseTitle={c.title} />
              {!f.plan && <ChooseSelf courseId={c.id} />}
            </div>
          )}
        </>
      )}
      {f.covered && !f.exempt && <p className="text-emerald-800">Everything for this course is covered. Thank you! Your receipts are in Documents &amp; certificates.</p>}
    </div>
  );
}

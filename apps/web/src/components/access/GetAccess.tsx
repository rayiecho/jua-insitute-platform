import Link from 'next/link';
import type { CourseAccess } from '@/lib/access';
import { localPrices, usd } from '@/lib/access';
import { T } from '@/content/access-text';
import { LockIcon } from '@/components/learn/LessonType';

/** A date in Kenya time, e.g. "Mon 18 Jan". */
export const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' });

/** True when the learner already has access for every week (scholar, paid, hub, staff). */
export const covered = (a: CourseAccess) => a.remainingUsd <= 0.01 && a.status !== 'free_only';

const big = 'flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left font-semibold';

/** The three ways to keep going after the free weeks: shown from day 1, big buttons, little text. */
export function GetAccessOptions({ a }: { a: CourseAccess }) {
  const id = a.course.id;
  const app = a.application;
  const applied = app && !['withdrawn', 'declined', 'expired'].includes(app.status);
  const part = a.blocks.length ? a.owedUsd / a.blocks.length : a.owedUsd;
  return (
    <div className="grid gap-3">
      {applied ? (
        <Link href={`/dashboard/access?course=${id}`} className={`${big} bg-blue-50 text-blue-900`}>
          <span>
            {T.scholarshipName}
            <span className="block text-sm font-normal">{T.status[app.status] ?? app.status}</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      ) : (
        a.coveredPct === 0 && (
          <Link href={`/dashboard/access/apply?course=${id}`} className={`${big} bg-gold text-ink`}>
            <span>
              {T.optApply}
              <span className="block text-sm font-normal text-ink/75">{T.optApplyHint}</span>
            </span>
            <span aria-hidden>→</span>
          </Link>
        )
      )}
      <Link href={`/dashboard/access?course=${id}&plan=full#pay`} className={`${big} border border-ink/15 bg-white text-ink`}>
        <span>
          {T.optPayFull}
          <span className="block text-sm font-normal text-ink/60">{localPrices(a.remainingUsd || a.owedUsd, a.settings)}</span>
        </span>
        <span aria-hidden>→</span>
      </Link>
      {a.blocks.length > 1 && (
        <Link href={`/dashboard/access?course=${id}&plan=parts#pay`} className={`${big} border border-ink/15 bg-white text-ink`}>
          <span>
            {a.blocks.length === 3 ? T.optPayParts : `Pay in ${a.blocks.length} parts`}
            <span className="block text-sm font-normal text-ink/60">{T.optPayPartsHint(usd(Math.round(part * 100) / 100))}</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}

/** The card on the course home. */
export function GetAccessCard({ a }: { a: CourseAccess }) {
  if (covered(a)) return null;
  return (
    <section className="rounded-3xl border border-gold/50 bg-white p-5 sm:p-6">
      <h2 className="font-serif text-xl font-semibold text-ink">{T.getAccessTitle(a.gateWeek)}</h2>
      <p className="mt-1 text-sm text-ink/65">{T.getAccessBody(a.settings.free_weeks)}</p>
      <div className="mt-4">
        <GetAccessOptions a={a} />
      </div>
    </section>
  );
}

/** The friendly screen shown instead of a lesson whose week is not open. */
export function WeekGate({ a, week, reason, via }: { a: CourseAccess; week: number; reason: 'not_yet' | 'access'; via?: string | null }) {
  const opensAt = a.week(week).opensAt;
  const waiting = a.application && ['submitted', 'under_review'].includes(a.application.status);
  const part = a.blocks.findIndex((b) => week >= b.fromWeek && week <= b.toWeek);
  return (
    <div className="mx-auto max-w-xl rounded-[2rem] border border-gold/60 bg-white px-6 py-10 text-center sm:px-8">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15 text-amber">
        <LockIcon className="h-8 w-8" />
      </span>
      {reason === 'not_yet' ? (
        <>
          <h1 className="mt-5 font-serif text-2xl font-semibold text-ink">Week {week} opens on {day(opensAt)}</h1>
          <p className="mt-2 text-ink/70">{T.gateNotYet(day(opensAt))}</p>
          <Link href={`/dashboard/courses/${a.course.slug}`} className="mt-6 inline-flex rounded-full bg-gold px-6 py-3 font-semibold text-ink">
            {T.gatePractice}
          </Link>
        </>
      ) : (
        <>
          <h1 className="mt-5 font-serif text-2xl font-semibold text-ink">Week {week} opens once your fee is paid</h1>
          <p className="mt-2 text-ink/70">Your earlier weeks stay open. Pay the rest of your programme fee in Fees & access, and this week opens as soon as the payment is confirmed.</p>
          <Link href="/dashboard/access" className="mt-6 inline-flex rounded-full bg-gold px-6 py-3 font-semibold text-ink">
            Open Fees & access
          </Link>
          <br />
          <Link href={`/dashboard/courses/${a.course.slug}`} className="mt-5 inline-block text-sm font-semibold text-tan underline">
            {T.gatePractice}
          </Link>
        </>
      )}
    </div>
  );
}

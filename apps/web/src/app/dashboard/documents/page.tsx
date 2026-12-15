import Link from 'next/link';
import { courseRecords, issue, longDate, portalLearner, profileOf, receiptNo, studentNo, typingCertificate } from '@/lib/portal/core';
import { admissionReady } from '@/lib/access/admission';
import { isAdmin } from '@/lib/auth/guards';
import { tierName } from '@/lib/access/scholarships';
import { letterUrl } from '@/lib/programme';
import { COHORT, tierOf } from '@/content/programme';

export const dynamic = 'force-dynamic';

function Doc({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 rounded-2xl border border-border bg-white p-4 hover:border-gold">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-amber">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-ink/60">{sub}</span>
      </span>
      <span className="text-sm font-semibold text-tan">Open →</span>
    </Link>
  );
}
const Group = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="mt-9">
    <h2 className="font-serif text-xl font-semibold text-ink">{t}</h2>
    <div className="mt-3 grid gap-3 lg:grid-cols-2">{children}</div>
  </section>
);

/** Everything the learner can download. */
export default async function DocumentsPage() {
  const { admin, learner, user } = await portalLearner('/dashboard/documents');
  const [records, profile, { data: payments }] = await Promise.all([
    courseRecords(admin, learner.id),
    profileOf(admin, learner.id),
    admin.from('payments').select('id, receipt_no, description, amount, currency, paid_on').eq('user_id', learner.id).eq('voided', false).order('created_at', { ascending: false }),
  ]);
  const typing = await typingCertificate(admin, learner.id).catch(() => null);
  const adm = await admissionReady(admin, learner.id, { staff: isAdmin(user.email) });
  // Jua Programme learners: their admission letter is the one issued when they were admitted.
  const { data: prog } = await admin.from('programme_applications').select('token, award').eq('user_id', learner.id).eq('status', 'admitted').order('created_at', { ascending: false }).limit(1).maybeSingle();
  const earned = records.filter((r) => r.certificateId);
  for (const r of earned) await issue(admin, learner.id, 'certificate', r.courseId, `Certificate: ${r.title}`);
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Documents &amp; certificates</h1>
      <p className="mt-1 text-ink/60">
        {profile ? `Your student number is ${studentNo(profile)}. ` : ''}Open a document, then download it. Every document is stamped and has a code that anyone can check.
      </p>
      {records.length > 0 && (
        <>
          <Group t="Certificates and results">
            {earned.map((r) => (
              <Doc key={r.courseId} href={`/certificate/${r.certificateId}`} title={`Certificate: ${r.title}`} sub={`Earned ${longDate(r.completedAt!)}`} />
            ))}
            {typing && <Doc href={`/certificate/${typing.id}`} title="Certificate: Typing" sub={`${typing.wpm} words a minute · ${longDate(typing.created_at)}`} />}
            <Doc href="/document/transcript/all" title="Academic transcript" sub="All your courses" />
          </Group>
          {records
            .filter((r) => r.certNeeds)
            .map((r) => (
              <div key={r.courseId} className="mt-3 rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm text-ink">
                <p className="font-semibold">Certificate: {r.title}, not ready yet</p>
                <p className="mt-1 text-ink/75">{r.certNeeds!.text}</p>
                {r.certNeeds!.slug && (
                  <Link href={`/learn/${r.certNeeds!.slug}`} className="mt-2 inline-block font-semibold text-tan underline">
                    Open the last lesson →
                  </Link>
                )}
              </div>
            ))}
          <Group t="Student ID and admission">
            <Doc href="/document/id/card" title="Student ID card" sub="Front and back, ready to print" />
            {prog ? (
              <Doc href={letterUrl(prog.token)} title="Admission letter" sub={`${COHORT.name} · ${tierOf(prog.award)?.name ?? 'Jua Programme'}`} />
            ) : adm.ready ? (
              <Doc href="/document/admission/letter" title="Admission letter" sub={adm.award ? `With your ${tierName(adm.award.tier)}` : 'Shows that you may study all Jua programs'} />
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-white p-4 text-sm text-ink/70">
                <b className="block text-ink">Admission letter</b>
                Ready from week 3, once your Jua fee is paid or a Jua Foundation Scholarship is awarded.{' '}
                <Link href="/dashboard/access" className="font-semibold text-tan underline">
                  How to get it
                </Link>
              </div>
            )}
            {!prog && adm.award && <Doc href={`/document/award/${adm.award.id}`} title="Scholarship award letter" sub={tierName(adm.award.tier)} />}
          </Group>
        </>
      )}
      {!records.length && <p className="mt-8 text-ink/60">Join a course first, and your documents will appear here.</p>}
      <Group t="Fee receipts">
        {(payments ?? []).map((p) => (
          <Doc key={p.id} href={`/document/receipt/${p.id}`} title={`Receipt ${receiptNo(p.receipt_no)}`} sub={`${p.description} · ${p.currency === 'KES' ? 'KSh' : p.currency} ${Number(p.amount).toLocaleString('en-GB')}`} />
        ))}
        {!payments?.length && <p className="text-sm text-ink/55">You have no payments. A receipt appears here when a payment is recorded.</p>}
      </Group>
    </>
  );
}

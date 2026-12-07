import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { orderCourses } from '@/content/courses';
import { LogoMark } from '@/components/brand/Logo';
import { Stamp, stampDate, type Office } from '@/components/portal/Stamp';
import { PrintButton } from '@/components/portal/ui';
import { DownloadButtons } from '@/components/portal/Download';
import { Qr } from '@/components/portal/Qr';
import { courseRecords, fullName, issue, longDate, portalLearner, profileOf, receiptNo, studentNo } from '@/lib/portal/core';
import { SITE } from '@/content/site';
import { accessSettings, kes as kesFmt, rwf as rwfFmt, usd as usdFmt } from '@/lib/access';
import { tierName, tierShort } from '@/lib/access/scholarships';
import { TIER_PCT, type Tier } from '@/lib/access/rules';
import { T } from '@/content/access-text';
import { admissionReady } from '@/lib/access/admission';
import { isAdminEmail } from '@/lib/auth/admin-email';
import { signatories, type DocKind, type Signatory } from '@/lib/portal/signatory';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Document · Jua Institute', robots: { index: false } };

const money = (n: number, c: string) => `${c === 'KES' ? 'KSh' : c} ${Number(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;

function Paper({ office, stamp, word, code, at, signers = [], children }: { office: string; stamp: Office; word: string; code: string; at: string; signers?: Signatory[]; children: React.ReactNode }) {
  return (
    <article data-sheet className="mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-white p-[14mm] text-[15px] leading-relaxed text-ink shadow-xl print:min-h-[296mm] print:shadow-none">
      <header className="flex items-center gap-4 border-b-4 border-gold pb-5">
        <LogoMark className="h-16 w-16" />
        <div className="flex-1">
          <p className="font-serif text-2xl font-bold tracking-wide">JUA INSTITUTE</p>
          <p className="text-sm text-ink/65">{SITE.tagline}</p>
        </div>
        <div className="text-right text-xs leading-relaxed text-ink/65">
          <p className="font-semibold text-ink">{office}</p>
          <p>{SITE.hub.shortLocation}</p>
          <p>info@juainstitute.tech · juainstitute.tech</p>
        </div>
      </header>
      <div className="flex-1 py-5">{children}</div>
      <div className="flex break-inside-avoid items-end justify-between gap-6">
        {/* The people set to sign this document at /admin/certificates; a plain line when nobody is set. */}
        <div>
          {signers.length ? (
            <div className="flex gap-8">
              {signers.map((s) => (
                <div key={s.id} className="w-52">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.signature} alt={`Signature of ${s.name}`} className="mb-[-6px] h-16 max-w-full object-contain object-left" />
                  <div className="border-t border-ink pt-1 text-sm font-semibold">{s.name}</div>
                  <p className="text-xs text-ink/65">{s.title}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="w-56 border-t border-ink pt-1 text-sm font-semibold">{office}</div>
          )}
          <p className="mt-1 text-sm text-ink/65">For and on behalf of Jua Institute</p>
        </div>
        <Stamp office={stamp} word={word} date={stampDate(at)} code={code} className="h-40 w-40" />
      </div>
      <footer className="mt-4 flex items-center justify-center gap-4 border-t border-border pt-3 text-xs text-ink/55">
        <Qr text={`https://juainstitute.tech/verify/${code}`} className="h-16 w-16" />
        <span>
          Document code <b className="font-mono text-ink">{code}</b>
          <br />
          Scan, or check it at juainstitute.tech/verify/{code}
        </span>
      </footer>
    </article>
  );
}
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <tr className="border-b border-border">
    <td className="w-48 py-2 text-ink/60">{k}</td>
    <td className="py-2 font-semibold">{v}</td>
  </tr>
);
const Sec = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="mt-6 break-inside-avoid">
    <h2 className="border-b-2 border-gold pb-1 font-serif text-lg font-bold uppercase tracking-wide">{t}</h2>
    <div className="mt-3">{children}</div>
  </section>
);
const Line = ({ k, v }: { k: string; v: string }) => (
  <p className="flex gap-[1.5mm] leading-[1.45]">
    <span className="w-[13mm] shrink-0 text-ink/60">{k}</span>
    <b>{v}</b>
  </p>
);
const grade = (n: number | null) => (n == null ? '—' : n >= 80 ? 'Distinction' : n >= 70 ? 'Credit' : n >= 50 ? 'Pass' : 'Below pass');

/** Printable documents: admission letter, receipt, transcript, student ID and CV. Learners see only their own. */
export default async function DocumentPage({ params }: { params: Promise<{ kind: string; ref: string }> }) {
  const { kind, ref } = await params;
  const { admin, learner } = await portalLearner(`/document/${kind}/${ref}`);
  const name = fullName(learner);
  if (!name)
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-card px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink">Add your name first</h1>
        <p className="max-w-md text-ink/65">Your documents need your full name, as you want it written on them.</p>
        <Link href="/dashboard/profile" className="rounded-full bg-gold px-6 py-3 font-semibold text-ink">
          Open my profile
        </Link>
      </main>
    );
  const profile = await profileOf(admin, learner.id);
  if (!profile) notFound();
  const no = studentNo(profile);
  const people = await signatories(admin);
  const signedBy = (k: DocKind) => people.filter((p) => p.signs.includes(k)).slice(0, 2);
  const now = new Date().toISOString();
  let body: React.ReactNode = null;
  let page = 'A4';

  if (kind === 'admission') {
    // One letter for every program.
    if (ref !== 'letter') redirect('/document/admission/letter');
    const [{ data: first }, { data: open }] = await Promise.all([
      admin.from('enrollments').select('enrolled_at').eq('user_id', learner.id).order('enrolled_at').limit(1).maybeSingle(),
      admin.from('courses').select('slug, title').eq('status', 'live'),
    ]);
    if (!first) notFound();
    // Issued once the Jua fee is paid (in full or a first part) or a scholarship is awarded.
    const adm = await admissionReady(admin, learner.id, { staff: isAdminEmail(learner.email) });
    if (!adm.ready) redirect('/dashboard/access');
    const acc = adm.access;
    const dueParts = acc ? acc.blocks.filter((x) => !x.paid) : [];
    const doc = await issue(admin, learner.id, 'admission', 'letter', 'Admission letter');
    if (!doc) notFound();
    body = (
      <Paper office="Office of the Registrar" stamp="registrar" word="ADMITTED" code={doc.code} at={doc.issued_at} signers={signedBy('admission')}>
        <p className="text-right">{longDate(doc.issued_at)}</p>
        <p className="mt-5">
          <b>{name}</b>
          <br />
          Student number: {no}
          {profile.location && (
            <>
              <br />
              {profile.location}
            </>
          )}
        </p>
        <p className="mt-5">Dear {learner.first_name},</p>
        <h1 className="mt-4 font-serif text-xl font-bold uppercase underline decoration-gold underline-offset-4">Admission to Jua Institute</h1>
        <p className="mt-4">
          We are pleased to confirm your admission to Jua Institute. You have been a Jua learner since <b>{longDate(first.enrolled_at)}</b>, and you are eligible to study in all our programs:
        </p>
        <ul className="mt-3 grid list-disc grid-cols-2 gap-x-6 gap-y-1 pl-6 font-semibold">
          {orderCourses(open ?? []).map((c) => (
            <li key={c.slug}>{c.title}</li>
          ))}
        </ul>
        <p className="mt-4">You may join any of them, and any program we open later, from your dashboard. Each ends with a final project, a final test and a Jua certificate.</p>
        {acc && acc.ready && acc.status !== 'staff' && (
          <Sec t="Your Jua fee">
            <table className="w-full text-[14px]">
              <tbody>
                <Row k="Jua fee (every course)" v={usdFmt(acc.priceUsd)} />
                {adm.award && <Row k="Jua Foundation Scholarship" v={`${tierName(adm.award.tier)}: ${TIER_PCT[adm.award.tier]}% of the fee (${usdFmt(Math.round(acc.priceUsd * TIER_PCT[adm.award.tier]) / 100)})`} />}
                {acc.status === 'hub' && <Row k="Hub learner" v="Free during the pilot at the Ogwedhi hub" />}
                <Row k="Paid so far" v={usdFmt(Math.round(acc.paidUsd * 100) / 100)} />
                <Row k="Still to pay" v={acc.remainingUsd > 0.01 ? `${usdFmt(acc.remainingUsd)} (about ${kesFmt(acc.remainingUsd * acc.settings.usd_to_kes)} or ${rwfFmt(acc.remainingUsd * acc.settings.usd_to_rwf)})` : 'Nothing: fully covered'} />
                {acc.remainingUsd > 0.01 &&
                  dueParts.map((x) => (
                    <Row key={x.index} k={`Pay by ${longDate(new Date(x.dueAt).toISOString())}`} v={`${usdFmt(x.amountUsd)} · opens ${x.fromWeek === x.toWeek ? `week ${x.fromWeek}` : `weeks ${x.fromWeek}–${x.toWeek}`}${x.index === acc.blocks.length - 1 ? ' and the certificate' : ''}`} />
                  ))}
              </tbody>
            </table>
            {acc.remainingUsd > 0.01 && <p className="mt-2">Pay at once or by each date above, from Dashboard → Access &amp; scholarships (M-Pesa or MTN MoMo). A part paid late keeps {acc.settings.grace_days} days of grace.</p>}
            {adm.award && <p className="mt-2">Your scholarship award letter is in Documents &amp; certificates.</p>}
          </Sec>
        )}
        <p className="mt-3">You can study at any time, practise on the screen, ask the AI tutor, join live classes and book a facilitator.</p>
        <p className="mt-3">Please keep your student number safe and use it whenever you write to us. By studying with Jua you agree to follow our Terms, to do your own work, and to treat other learners with respect.</p>
        <p className="mt-3">Welcome to Jua Institute. We look forward to seeing you grow.</p>
        <p className="mt-5">Yours sincerely,</p>
      </Paper>
    );
  } else if (kind === 'award') {
    // A Jua Foundation Scholarship award letter (lib/access/scholarships.ts), for the learner it was awarded to.
    if (!/^[0-9a-f-]{36}$/i.test(ref)) notFound();
    const { data: app } = await admin.from('scholarship_applications').select('id, course_id, status, tier_awarded, decided_at, offer_expires_at, accepted_at, round:scholarship_rounds(name), course:courses(title)').eq('id', ref).eq('user_id', learner.id).maybeSingle();
    if (!app || !['awarded', 'accepted'].includes(app.status) || !app.tier_awarded) notFound();
    const tier = app.tier_awarded as Tier;
    const s = await accessSettings(admin);
    const { data: fund } = await admin.from('course_funding').select('price_usd').eq('user_id', learner.id).eq('course_id', app.course_id).maybeSingle();
    const price = Number(fund?.price_usd ?? s.course_price_usd);
    const course = (Array.isArray(app.course) ? app.course[0] : (app.course as { title: string } | null))?.title ?? 'your course';
    const roundName = (Array.isArray(app.round) ? app.round[0] : (app.round as { name: string } | null))?.name;
    const covered = Math.round(price * TIER_PCT[tier]) / 100;
    const toPay = Math.max(0, Math.round((price - covered) * 100) / 100);
    const doc = await issue(admin, learner.id, 'award', app.id, 'Jua Foundation Scholarship award letter');
    if (!doc) notFound();
    body = (
      <Paper office="Jua Foundation Scholarships · Administration Office" stamp="administration" word="AWARDED" code={doc.code} at={doc.issued_at} signers={signedBy('award')}>
        <p className="text-right">{longDate(app.decided_at ?? doc.issued_at)}</p>
        <p className="mt-5">
          <b>{name}</b>
          <br />
          Student number: {no}
        </p>
        <p className="mt-5">Dear {learner.first_name},</p>
        <h1 className="mt-4 font-serif text-xl font-bold uppercase underline decoration-gold underline-offset-4">Jua Foundation Scholarship: {tierName(tier)}</h1>
        <p className="mt-4">{T.awardTitle(tierShort(tier), course)}</p>
        {tier === 'full' && <p className="mt-2">As a Full Scholarship holder, you are a <b>{T.foundingScholar}</b>.</p>}
        <table className="mt-4 w-full text-[14px]">
          <tbody>
            <Row k="Applied from" v={course} />
            {roundName && <Row k="Round" v={roundName} />}
            <Row k="Jua fee (every course)" v={usdFmt(price)} />
            <Row k="Scholarship covers" v={`${TIER_PCT[tier]}% of the fee (${usdFmt(covered)})`} />
            <Row k="You pay" v={toPay > 0 ? `${usdFmt(toPay)} (about ${kesFmt(toPay * s.usd_to_kes)} or ${rwfFmt(toPay * s.usd_to_rwf)}), at once or in parts` : 'Nothing: your tuition is fully covered'} />
          </tbody>
        </table>
        {app.status === 'awarded' && (
          <Sec t="Accept your scholarship">
            <p>
              Sign in at juainstitute.tech and open <b>Dashboard → Access &amp; scholarships</b>. Press <b>{T.acceptButton}</b>
              {app.offer_expires_at ? ` by ${longDate(app.offer_expires_at)}` : ''}. If it is not accepted in time, the scholarship goes to the next learner.
            </p>
          </Sec>
        )}
        {toPay > 0 && (
          <Sec t="How to pay what is left">
            <p>Open Dashboard → Access &amp; scholarships and pay by M-Pesa or MTN MoMo, at once or in parts. Your receipt appears in Documents once the payment is confirmed.</p>
          </Sec>
        )}
        <Sec t="Keeping your scholarship">
          <p>
            {T.keepRule(s.scholar_week_deadline_weeks)} If you are inactive for {s.scholar_inactive_weeks} weeks, we will remind you first; after that the scholarship may be paused so another learner can use it. Your progress is never deleted.
          </p>
        </Sec>
        <p className="mt-4">This scholarship covers the Jua fee, which opens every Jua course. Congratulations, and keep learning: we look forward to giving you your Certificate of Completion. Your admission letter is in Documents &amp; certificates.</p>
        <p className="mt-5">Yours sincerely,</p>
      </Paper>
    );
  } else if (kind === 'receipt') {
    if (!/^[0-9a-f-]{36}$/i.test(ref)) notFound();
    const { data: p } = await admin.from('payments').select('*, course:courses(title)').eq('id', ref).eq('user_id', learner.id).eq('voided', false).maybeSingle();
    if (!p) notFound();
    const doc = await issue(admin, learner.id, 'receipt', ref, `Receipt ${receiptNo(p.receipt_no)}`);
    if (!doc) notFound();
    const course = (Array.isArray(p.course) ? p.course[0] : p.course) as { title: string } | null;
    body = (
      <Paper office="Office of the Registrar" stamp="registrar" word="PAID" code={doc.code} at={doc.issued_at} signers={signedBy('receipt')}>
        <div className="flex items-end justify-between">
          <h1 className="font-serif text-3xl font-bold">Official receipt</h1>
          <p className="font-mono text-lg font-bold">{receiptNo(p.receipt_no)}</p>
        </div>
        <table className="mt-8 w-full">
          <tbody>
            <Row k="Received from" v={name} />
            <Row k="Student number" v={no} />
            <Row k="For" v={p.description} />
            {course && <Row k="Course" v={course.title} />}
            <Row k="Date paid" v={longDate(`${p.paid_on}T09:00:00Z`)} />
            <Row k="Paid by" v={p.method} />
            {p.reference && <Row k="Reference" v={p.reference} />}
          </tbody>
        </table>
        <div className="mt-8 flex items-center justify-between rounded-2xl bg-card px-6 py-5">
          <span className="font-semibold">Amount received</span>
          <span className="font-serif text-3xl font-bold">{money(p.amount, p.currency)}</span>
        </div>
        <p className="mt-8">Thank you. This receipt confirms that your payment was received by Jua Institute.</p>
      </Paper>
    );
  } else if (kind === 'transcript') {
    const all = await courseRecords(admin, learner.id);
    const list = ref === 'all' ? all : all.filter((x) => x.courseId === ref);
    if (!list.length) notFound();
    const doc = await issue(admin, learner.id, 'transcript', ref, ref === 'all' ? 'Academic transcript' : `Transcript: ${list[0].title}`);
    if (!doc) notFound();
    body = (
      <Paper office="Academic Affairs Office" stamp="academic" word="RESULTS" code={doc.code} at={now} signers={signedBy('transcript')}>
        <h1 className="font-serif text-3xl font-bold">Academic transcript</h1>
        <table className="mt-5 w-full">
          <tbody>
            <Row k="Name" v={name} />
            <Row k="Student number" v={no} />
            <Row k="Printed on" v={longDate(now)} />
          </tbody>
        </table>
        {list.map((r) => (
          <section key={r.courseId} className="mt-7">
            <div className="flex items-baseline justify-between border-b-2 border-ink pb-1">
              <h2 className="font-serif text-lg font-bold">{r.title}</h2>
              <span className="text-sm font-semibold">{r.certificateId ? `Completed ${longDate(r.completedAt!)}` : `In progress: ${r.pct}%`}</span>
            </div>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ink/55">
                  <th className="py-1">Lesson</th>
                  <th className="w-20 py-1 text-right">Score</th>
                  <th className="w-20 py-1 text-right">Percent</th>
                </tr>
              </thead>
              <tbody>
                {r.quizzes.map((q) => (
                  <tr key={q.title} className="border-b border-border/70">
                    <td className="py-1">{q.title}</td>
                    <td className="py-1 text-right">
                      {q.best}/{q.total}
                    </td>
                    <td className="py-1 text-right">{Math.round((q.best / q.total) * 100)}%</td>
                  </tr>
                ))}
                {!r.quizzes.length && (
                  <tr>
                    <td className="py-2 text-ink/55" colSpan={3}>
                      No results yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="mt-2 flex flex-wrap gap-x-6 text-sm">
              <span>
                Lessons: <b>{`${r.done}/${r.total}`}</b>
              </span>
              <span>
                Average: <b>{r.average != null ? `${r.average}%` : '—'}</b>
              </span>
              <span>
                Grade: <b>{r.certificateId ? grade(r.average) : 'In progress'}</b>
              </span>
              {r.startScore && (
                <span>
                  Starting test: <b>{r.startScore}</b>
                </span>
              )}
              {r.finalScore && (
                <span>
                  Final test: <b>{r.finalScore}</b>
                </span>
              )}
            </p>
          </section>
        ))}
        <p className="mt-6 text-xs text-ink/55">Scores are the learner&apos;s best try on each lesson quiz. Grades: Distinction 80% and above, Credit 70 to 79%, Pass 50 to 69%.</p>
      </Paper>
    );
  } else if (kind === 'id') {
    const { count } = await admin.from('enrollments').select('id', { count: 'exact', head: true }).eq('user_id', learner.id);
    if (!count) notFound();
    const doc = await issue(admin, learner.id, 'id', 'card', 'Student ID');
    if (!doc) notFound();
    const until = new Date(doc.issued_at);
    until.setFullYear(until.getFullYear() + 1);
    page = '85.6mm 54mm';
    const card = 'relative h-[54mm] w-[85.6mm] shrink-0 overflow-hidden rounded-[3mm] shadow-xl print:rounded-none print:shadow-none';
    const verify = `https://juainstitute.tech/verify/${doc.code}`;
    body = (
      <div className="id-cards mx-auto flex w-max flex-col items-center gap-6 print:block">
        <div data-sheet className={`${card} flex flex-col bg-white`}>
          <div className="flex h-[13mm] shrink-0 items-center gap-[2.5mm] border-t-[0.9mm] border-gold bg-ink px-[4mm]">
            <LogoMark className="h-[9.5mm] w-[9.5mm]" />
            <div className="flex-1 leading-none">
              <p className="font-serif text-[4.6mm] font-bold tracking-wide text-white">JUA INSTITUTE</p>
              <p className="mt-[1.1mm] text-[2.1mm] text-gold">{SITE.tagline}</p>
            </div>
            <p className="text-right text-[2.1mm] font-bold uppercase leading-tight tracking-wider text-white/80">
              Student
              <br />
              identity card
            </p>
          </div>
          <div className="flex min-h-0 flex-1 items-center gap-[3.5mm] px-[4mm]">
            {profile.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photo} alt="" className="h-[25mm] w-[21.5mm] shrink-0 rounded-[1.5mm] border-[0.6mm] border-gold object-cover" />
            ) : (
              <div className="flex h-[25mm] w-[21.5mm] shrink-0 items-center justify-center rounded-[1.5mm] border-[0.6mm] border-gold bg-card text-center text-[2.2mm] text-ink/50">Add your photo in My profile</div>
            )}
            <div className="min-w-0 flex-1 text-[2.4mm] text-ink">
              <p className={`font-serif font-bold leading-[1.1] ${name.length > 20 ? 'text-[3.5mm]' : 'text-[4.3mm]'}`}>{name}</p>
              <p className="mt-[0.8mm] text-[2.6mm] font-bold text-amber">Student</p>
              <div className="mt-[1.4mm] border-t-[0.2mm] border-border pt-[1.4mm]">
                <Line k="Number" v={no} />
                <Line k="Issued" v={stampDate(doc.issued_at)} />
                <Line k="Valid until" v={stampDate(until.toISOString())} />
              </div>
            </div>
            <div className="flex w-[17mm] shrink-0 flex-col items-center">
              <Qr text={verify} className="h-[14.5mm] w-[14.5mm]" />
              <p className="text-[1.8mm] text-ink/60">Scan to verify</p>
              <Stamp office="administration" word="STUDENT" date={stampDate(doc.issued_at)} code={doc.code} className="mt-[0.6mm] h-[14.5mm] w-[14.5mm]" />
            </div>
          </div>
          <div className="flex h-[5.5mm] shrink-0 items-center justify-center border-b-[0.9mm] border-gold bg-ink text-[2.1mm] font-semibold text-white">juainstitute.tech&nbsp; | &nbsp;info@juainstitute.tech</div>
        </div>
        <div data-sheet className={`${card} flex flex-col border-y-[0.9mm] border-gold bg-ink px-[6mm] py-[4mm] text-white`}>
          <div className="flex items-center gap-[2.5mm]">
            <LogoMark className="h-[9mm] w-[9mm]" />
            <p className="font-serif text-[3.6mm] font-bold text-gold">This card belongs to Jua Institute.</p>
          </div>
          <p className="mt-[2.5mm] text-[2.5mm] leading-snug text-white/85">It shows that the person pictured is a Jua learner. It is not a national ID. If found, please return it to any Jua hub or write to info@juainstitute.tech.</p>
          <p className="mt-[2mm] text-[2.5mm] text-white/85">{SITE.hub.shortLocation}</p>
          <p className="mt-auto rounded-[1.5mm] bg-white px-[3mm] py-[1.6mm] text-center text-[2.4mm] text-ink">
            Check this card: <b>juainstitute.tech/verify/{doc.code}</b>
          </p>
        </div>
      </div>
    );
  } else if (kind === 'cv') {
    const cv = profile.cv ?? {};
    const list = await courseRecords(admin, learner.id);
    const skills = (cv.skills ?? '').split(/\n|,|•/).map((x) => x.trim()).filter(Boolean);
    body = (
      <article className="mx-auto min-h-[297mm] w-full max-w-[210mm] bg-white p-[16mm] text-[15px] leading-relaxed text-ink shadow-xl print:min-h-0 print:shadow-none">
        <header className="flex items-center gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {profile.photo && <img src={profile.photo} alt="" className="h-28 w-28 rounded-2xl object-cover" />}
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-4xl font-bold">{name}</h1>
            {cv.headline && <p className="mt-1 text-lg text-tan">{cv.headline}</p>}
            <p className="mt-2 text-sm text-ink/70">{[profile.phone, learner.email, profile.location].filter(Boolean).join(' · ')}</p>
          </div>
        </header>
        {cv.summary && <Sec t="Profile">{cv.summary}</Sec>}
        {cv.experience?.length ? (
          <Sec t="Experience">
            {cv.experience.map((x, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between gap-4">
                  <b>{[x.role, x.place].filter(Boolean).join(', ')}</b>
                  <span className="shrink-0 text-sm text-ink/60">{x.dates}</span>
                </div>
                {x.details && <p className="whitespace-pre-line text-ink/80">{x.details}</p>}
              </div>
            ))}
          </Sec>
        ) : null}
        {cv.education?.length ? (
          <Sec t="Education">
            {cv.education.map((x, i) => (
              <div key={i} className="mb-1 flex justify-between gap-4">
                <span>
                  <b>{x.award}</b>
                  {x.place && `, ${x.place}`}
                </span>
                <span className="shrink-0 text-sm text-ink/60">{x.dates}</span>
              </div>
            ))}
          </Sec>
        ) : null}
        {list.length > 0 && (
          <Sec t="Training at Jua Institute">
            {list.map((r) => (
              <div key={r.courseId} className="mb-1 flex justify-between gap-4">
                <b>{r.title}</b>
                <span className="shrink-0 text-sm text-ink/60">{r.certificateId ? `Certificate, ${longDate(r.completedAt!)}` : `In progress (${r.pct}%)`}</span>
              </div>
            ))}
          </Sec>
        )}
        {skills.length > 0 && (
          <Sec t="Skills">
            <ul className="grid grid-cols-2 gap-x-6 pl-5">
              {skills.map((s) => (
                <li key={s} className="list-disc">
                  {s}
                </li>
              ))}
            </ul>
          </Sec>
        )}
        {cv.languages && <Sec t="Languages">{cv.languages}</Sec>}
        {cv.referees && (
          <Sec t="Referees">
            <p className="whitespace-pre-line">{cv.referees}</p>
          </Sec>
        )}
      </article>
    );
  } else notFound();

  return (
    <main className="flex-1 bg-[#efe7da] px-4 py-8 print:bg-white print:p-0">
      <style>{`@page { size: ${page}; margin: 0 } @media print { .no-print { display: none !important } * { -webkit-print-color-adjust: exact; print-color-adjust: exact } .id-cards > * + * { break-before: page } }`}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center gap-3">
        <Link href={kind === 'cv' ? '/dashboard/cv' : '/dashboard/documents'} className="flex-1 font-semibold text-tan hover:text-ink">
          ← Back to my dashboard
        </Link>
        {kind === 'cv' ? (
          <>
            <span className="text-sm text-ink/60">In the print window, choose “Save as PDF”.</span>
            <PrintButton />
          </>
        ) : (
          <DownloadButtons card={kind === 'id'} name={`Jua ${{ id: 'student ID', admission: 'admission letter', award: 'award letter', receipt: 'receipt', transcript: 'transcript' }[kind] ?? kind} - ${name}`} />
        )}
      </div>
      <div className="overflow-x-auto print:overflow-visible">{body}</div>
    </main>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { Stamp, stampDate, type Office } from '@/components/portal/Stamp';
import { PrintButton } from '@/components/portal/ui';
import { courseRecords, fullName, issue, longDate, portalLearner, profileOf, receiptNo, studentNo } from '@/lib/portal/core';
import { SITE } from '@/content/site';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Document · Jua Institute', robots: { index: false } };

const money = (n: number, c: string) => `${c === 'KES' ? 'KSh' : c} ${Number(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;

function Paper({ office, stamp, word, code, at, children }: { office: string; stamp: Office; word: string; code: string; at: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-white p-[14mm] text-[15px] leading-relaxed text-ink shadow-xl print:min-h-[296mm] print:shadow-none">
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
      <div className="flex-1 py-8">{children}</div>
      <div className="flex break-inside-avoid items-end justify-between gap-6">
        <div>
          <div className="w-56 border-t border-ink pt-1 text-sm font-semibold">{office}</div>
          <p className="text-sm text-ink/65">For and on behalf of Jua Institute</p>
        </div>
        <Stamp office={stamp} word={word} date={stampDate(at)} code={code} className="h-44 w-44" />
      </div>
      <footer className="mt-6 border-t border-border pt-3 text-center text-xs text-ink/55">
        Document code <b className="font-mono text-ink">{code}</b>. Check it at juainstitute.tech/verify/{code}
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
const grade = (n: number | null) => (n == null ? '—' : n >= 80 ? 'Distinction' : n >= 70 ? 'Credit' : n >= 50 ? 'Pass' : 'Below pass');

/** Printable documents: admission letter, receipt, transcript, letter of studentship, student ID and CV. Learners see only their own. */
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
  const now = new Date().toISOString();
  let body: React.ReactNode = null;
  let page = 'A4';

  if (kind === 'admission') {
    const r = (await courseRecords(admin, learner.id)).find((x) => x.courseId === ref);
    if (!r) notFound();
    const doc = await issue(admin, learner.id, 'admission', ref, `Admission letter: ${r.title}`);
    if (!doc) notFound();
    body = (
      <Paper office="Office of the Registrar" stamp="registrar" word="ADMITTED" code={doc.code} at={doc.issued_at}>
        <p className="text-right">{longDate(doc.issued_at)}</p>
        <p className="mt-6">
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
        <p className="mt-6">Dear {learner.first_name},</p>
        <h1 className="mt-4 font-serif text-xl font-bold uppercase underline decoration-gold underline-offset-4">Admission to {r.title}</h1>
        <p className="mt-5">
          We are pleased to confirm your admission to <b>{r.title}</b> at Jua Institute. You were enrolled on <b>{longDate(r.enrolledAt)}</b>. The course has {r.weeks.length} weeks and {r.total} lessons, ending with a final project, a final test and a Jua certificate.
        </p>
        <p className="mt-4">As a Jua learner you can study at any time on your dashboard, practise on the screen, ask the AI tutor, join live classes and book a facilitator.</p>
        <p className="mt-4">Please keep your student number safe and use it whenever you write to us. By studying with Jua you agree to follow our Terms, to do your own work, and to treat other learners with respect.</p>
        <p className="mt-4">Welcome to Jua Institute. We look forward to seeing you grow.</p>
        <p className="mt-6">Yours sincerely,</p>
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
      <Paper office="Office of the Registrar" stamp="registrar" word="PAID" code={doc.code} at={doc.issued_at}>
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
      <Paper office="Academic Affairs Office" stamp="academic" word="RESULTS" code={doc.code} at={now}>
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
  } else if (kind === 'letter') {
    const list = await courseRecords(admin, learner.id);
    if (!list.length) notFound();
    const doc = await issue(admin, learner.id, 'letter', 'status', 'Letter of studentship');
    if (!doc) notFound();
    body = (
      <Paper office="Administration Office" stamp="administration" word="CERTIFIED" code={doc.code} at={now}>
        <p className="text-right">{longDate(now)}</p>
        <p className="mt-8 font-semibold">TO WHOM IT MAY CONCERN</p>
        <h1 className="mt-4 font-serif text-xl font-bold uppercase underline decoration-gold underline-offset-4">Letter of studentship</h1>
        <p className="mt-6">
          This is to confirm that <b>{name}</b>, student number <b>{no}</b>, is a learner at Jua Institute, enrolled in:
        </p>
        <ul className="mt-4 list-disc space-y-1 pl-6">
          {list.map((r) => (
            <li key={r.courseId}>
              <b>{r.title}</b>, since {longDate(r.enrolledAt)} ({r.certificateId ? 'completed' : `${r.pct}% complete`})
            </li>
          ))}
        </ul>
        <p className="mt-6">Any help given to this learner will be appreciated. For questions, write to info@juainstitute.tech.</p>
        <p className="mt-8">Yours faithfully,</p>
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
    const card = 'relative h-[54mm] w-[85.6mm] overflow-hidden rounded-[3mm] shadow-xl print:rounded-none print:shadow-none';
    body = (
      <div className="id-cards flex flex-col items-center gap-6 print:block">
        <div className={`${card} bg-white`}>
          <div className="flex h-[13mm] items-center gap-[2mm] bg-ink px-[4mm]">
            <LogoMark className="h-[9mm] w-[9mm]" />
            <div className="flex-1 leading-none">
              <p className="font-serif text-[4mm] font-bold text-white">JUA INSTITUTE</p>
              <p className="mt-[1mm] text-[2mm] text-gold">{SITE.tagline}</p>
            </div>
            <p className="text-[2.4mm] font-bold uppercase tracking-widest text-gold">Student ID</p>
          </div>
          <div className="flex gap-[4mm] p-[4mm]">
            {profile.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photo} alt="" className="h-[27mm] w-[23mm] rounded-[1.5mm] border border-border object-cover" />
            ) : (
              <div className="flex h-[27mm] w-[23mm] items-center justify-center rounded-[1.5mm] bg-card text-center text-[2.2mm] text-ink/50">Add your photo in My profile</div>
            )}
            <div className="min-w-0 flex-1 text-[2.5mm] leading-tight text-ink">
              <p className="font-serif text-[4.2mm] font-bold leading-[1.1]">{name}</p>
              <p className="mt-[2.5mm] text-ink/55">Student number</p>
              <p className="font-mono text-[3.4mm] font-bold">{no}</p>
              <div className="mt-[2mm] space-y-[1.2mm]">
                <div>
                  <p className="text-ink/55">Issued</p>
                  <p className="font-bold">{stampDate(doc.issued_at)}</p>
                </div>
                <div>
                  <p className="text-ink/55">Valid until</p>
                  <p className="font-bold">{stampDate(until.toISOString())}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute bottom-[2.5mm] right-[2.5mm]">
            <Stamp office="administration" word="STUDENT" date={stampDate(doc.issued_at)} code={doc.code} className="h-[19mm] w-[19mm]" />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[1.6mm] bg-gold" />
        </div>
        <div className={`${card} bg-ink p-[5mm] text-white`}>
          <p className="font-serif text-[3.6mm] font-bold text-gold">This card belongs to Jua Institute.</p>
          <p className="mt-[2mm] text-[2.6mm] leading-snug text-white/80">It shows that the person pictured is a Jua learner. It is not a national ID. If found, please return it to any Jua hub or write to info@juainstitute.tech.</p>
          <p className="mt-[3mm] text-[2.6mm] text-white/80">{SITE.hub.shortLocation}</p>
          <div className="absolute inset-x-[5mm] bottom-[5mm] rounded-[2mm] bg-white px-[3mm] py-[2mm] text-[2.5mm] text-ink">
            Check this card at <b>juainstitute.tech/verify/{doc.code}</b>
          </div>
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
        <span className="text-sm text-ink/60">In the print window, choose “Save as PDF”.</span>
        <PrintButton />
      </div>
      <div className="overflow-x-auto print:overflow-visible">{body}</div>
    </main>
  );
}

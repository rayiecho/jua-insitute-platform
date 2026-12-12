import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Paper } from '@/components/portal/Paper';
import { DownloadButtons } from '@/components/portal/Download';
import { createAdminClient } from '@/lib/supabase/admin';
import { issue, longDate } from '@/lib/portal/core';
import { signatories } from '@/lib/portal/signatory';
import { dueOf, ensureAccount, loadApp, offerUrl } from '@/lib/programme';
import { ATTEND, COHORT, tierOf } from '@/content/programme';
import { orderCourses } from '@/content/courses';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admission letter · Jua Programme', robots: { index: false } };

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <tr className="border-b border-border">
    <td className="w-52 py-2 align-top text-ink/60">{k}</td>
    <td className="py-2 font-semibold">{v}</td>
  </tr>
);

/** The Jua Programme admission letter, opened from the link in the admission email (private token). */
export default async function ProgrammeLetter({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/.test(token)) notFound();
  const admin = createAdminClient();
  const app = await loadApp(admin, { token });
  if (!app || !['offered', 'admitted'].includes(app.status) || !app.award) notFound();
  const userId = await ensureAccount(admin, app);
  if (!userId) notFound();
  const [doc, people, { data: courses }, due] = await Promise.all([
    issue(admin, userId, 'admission', app.cohort, 'Admission letter: Jua Programme'),
    signatories(admin),
    admin.from('courses').select('slug, title').in('slug', app.programmes ?? []),
    dueOf(admin, app),
  ]);
  if (!doc) notFound();
  const tier = tierOf(app.award)!;
  const progs = orderCourses((courses ?? []) as { slug: string; title: string }[]);
  const first = app.name.split(/\s+/)[0];

  return (
    <main className="flex-1 bg-[#efe7da] px-4 py-8 print:bg-white print:p-0">
      <style>{`@page { size: A4; margin: 0 } @media print { .no-print { display: none !important } * { -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center gap-3">
        <Link href={offerUrl(app.token).replace('https://juainstitute.tech', '')} className="flex-1 font-semibold text-tan hover:text-ink">
          ← My admission
        </Link>
        <DownloadButtons name={`Jua admission letter - ${app.name}`} />
      </div>
      <div className="overflow-x-auto print:overflow-visible">
        <Paper office="Office of the Registrar" stamp="registrar" word="ADMITTED" code={doc.code} at={doc.issued_at} signers={people.filter((p) => p.signs.includes('admission')).slice(0, 2)}>
          <p className="text-right">{longDate(doc.issued_at)}</p>
          <p className="mt-5">
            <b>{app.name}</b>
            {app.district && (
              <>
                <br />
                {[app.district, app.country].filter(Boolean).join(', ')}
              </>
            )}
          </p>
          <p className="mt-5">Dear {first},</p>
          <h1 className="mt-4 font-serif text-xl font-bold uppercase underline decoration-gold underline-offset-4">Admission to the Jua Programme, {COHORT.name}</h1>
          <p className="mt-4">
            We are pleased to confirm your admission to the Jua Programme, {COHORT.name}, which runs from <b>{COHORT.datesLabel}</b>.
          </p>
          <table className="mt-4 w-full text-[14px]">
            <tbody>
              <Row k="Programmes (weeks 1–8)" v={progs.map((c) => c.title).join(' and ')} />
              <Row k="Weekly class" v={ATTEND.find((a) => a.v === app.attend)?.l ?? '—'} />
              <Row k="Orientation" v={`${COHORT.orientationLabel} 2027`} />
              <Row k="Programme starts" v={COHORT.startsLabel} />
              <Row k="Programme fee" v="US$50 for the full 3 months" />
              <Row k="Funding" v={tier.key === 'self' ? 'Self-sponsored' : tier.name} />
              <Row k="You pay" v={tier.key === 'self' ? (due.two ? 'US$25 at admission and US$25 by 8 March 2027' : 'US$50') : tier.pay} />
              <Row k="Paid so far" v={`US$${Math.round(due.paid * 100) / 100}`} />
            </tbody>
          </table>
          <p className="mt-4">
            Weeks 1–8 are your chosen programmes, with week 8 as the capstone week. Weeks 9–12 are the mission phase, with support from a pool of experienced mentors and coaches, followed by graduation. Every week you have one live class, a private 20-minute AI tutor session, two 15-minute office hours with a facilitator, and the learning platform at any time.
          </p>
          <p className="mt-3">
            This admission is a commitment: please attend your weekly class and complete your weekly work. {tier.key !== 'self' && 'Your scholarship can be withdrawn if you do not keep this commitment; you will always be warned first, except in cases of false information.'}
          </p>
          <p className="mt-3">Sign in to the Jua learning platform at juainstitute.tech/login with this email address: {app.email}.</p>
          <p className="mt-5">Welcome to Jua.</p>
        </Paper>
      </div>
    </main>
  );
}

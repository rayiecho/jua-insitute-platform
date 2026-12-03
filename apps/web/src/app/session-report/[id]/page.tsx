import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { LogoMark } from '@/components/brand/Logo';
import { ActionButton, PrintButton } from '@/components/portal/ui';
import { linesOf, meetAccess, type Report } from '@/lib/portal/meet';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Session report · Jua Institute', robots: { index: false } };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-8 border-b-2 border-gold pb-1 font-serif text-xl font-bold text-ink">{children}</h2>;

/** The report of one session, for its learner, its facilitator and staff. */
export default async function SessionReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await meetAccess(id);
  if ('error' in a) {
    if (a.status === 401) redirect(`/login?next=/session-report/${id}`);
    notFound();
  }
  const b = a.booking;
  const [{ data: row }, lines] = await Promise.all([a.admin.from('meet_reports').select('status, report').eq('booking_id', id).maybeSingle(), linesOf(a.admin, id)]);
  const r = row?.status === 'ready' ? (row.report as Report) : null;
  const time = { timeZone: 'Africa/Nairobi' } as const;
  return (
    <main className="flex-1 bg-[#efe7da] px-4 py-8 print:bg-white print:p-0">
      <style>{'@page { size: A4; margin: 14mm } @media print { .no-print { display: none !important } }'}</style>
      <div className="no-print mx-auto mb-6 flex max-w-3xl flex-wrap items-center gap-3">
        <Link href={a.isFac ? '/facilitator' : '/dashboard/bookings'} className="flex-1 font-semibold text-tan hover:text-ink">
          ← Back
        </Link>
        {r && <PrintButton label="Print or save as PDF" />}
      </div>
      <article className="mx-auto max-w-3xl rounded-3xl bg-white p-8 leading-relaxed text-ink shadow-xl sm:p-12 print:p-0 print:shadow-none">
        <header className="flex items-center gap-4 border-b-4 border-gold pb-5">
          <LogoMark className="h-14 w-14" />
          <div>
            <p className="font-serif text-xl font-bold">JUA INSTITUTE</p>
            <p className="text-sm text-ink/65">Session report</p>
          </div>
        </header>
        <h1 className="mt-6 font-serif text-3xl font-bold">{b.topic}</h1>
        <p className="mt-1 text-ink/65">
          {new Date(b.starts_at).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', ...time })} (Kenya time) · {a.fac?.name} and {a.learnerName}
          {a.course ? ` · ${a.course}` : ''}
        </p>
        {r ? (
          <>
            <H>Summary</H>
            <p className="mt-3 whitespace-pre-line">{r.summary}</p>
            {r.topics.length > 0 && <H>What was explained</H>}
            {r.topics.map((t, i) => (
              <section key={i} className="mt-4">
                <h3 className="font-semibold">{t.title}</h3>
                <p className="whitespace-pre-line text-ink/85">{t.notes}</p>
              </section>
            ))}
            {r.questions.length > 0 && <H>Questions</H>}
            {r.questions.map((q, i) => (
              <p key={i} className="mt-3">
                <b>{q.question}</b>
                <br />
                {q.answer}
              </p>
            ))}
            {([['Agreed', r.agreed], ['Next steps', r.next_steps]] as const).map(([t, xs]) =>
              xs.length ? (
                <div key={t}>
                  <H>{t}</H>
                  <ul className="mt-3 list-disc space-y-1 pl-6">
                    {xs.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            <p className="mt-8 text-xs text-ink/55">This report was written by AI from what was said, so it can have mistakes.</p>
          </>
        ) : (
          <div className="mt-8 rounded-2xl bg-card p-6">
            <p>{row?.status === 'making' ? 'The report is being written. Open this page again in a minute.' : lines.length ? 'The report is not written yet.' : 'No notes were made in this session.'}</p>
            {lines.length > 0 && row?.status !== 'making' && (
              <div className="mt-4">
                <ActionButton url="/api/meet/report" action="make" extra={{ id }} label="Write the report" />
              </div>
            )}
          </div>
        )}
        {lines.length > 0 && (
          <details className="mt-10 border-t border-border pt-6 print:hidden">
            <summary className="cursor-pointer font-serif text-xl font-semibold">Everything that was said</summary>
            <ul className="mt-4 space-y-3 text-sm">
              {lines.map((l, i) => (
                <li key={i}>
                  <span className="text-xs text-ink/50">{new Date(l.said_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...time })}</span> <b>{l.speaker}:</b> {l.text}
                </li>
              ))}
            </ul>
          </details>
        )}
      </article>
    </main>
  );
}

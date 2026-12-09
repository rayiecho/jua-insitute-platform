import Link from 'next/link';
import { AI_WRITTEN, ReportBody } from './ReportBody';
import type { ClassNote, OfficeHour, TutorNote } from '@/lib/notes';
import type { Report } from '@/lib/portal/meet';

type Item = { key: string; at: string; kind: 'class' | 'tutor' | 'office'; title: string; sub: string; report: Report; href?: string };
const KIND: Record<Item['kind'], [string, string]> = {
  class: ['Class', 'bg-ink text-white'],
  tutor: ['AI tutor', 'bg-gold/30 text-ink'],
  office: ['Office hours', 'bg-emerald-50 text-emerald-900'],
};

/** Class notes, AI tutor notes and office-hours reports in one list, newest first. */
export function NotesTimeline({ classNotes, tutorNotes, officeHours, empty }: { classNotes: ClassNote[]; tutorNotes: TutorNote[]; officeHours: OfficeHour[]; empty: string }) {
  const items: Item[] = [
    ...classNotes.filter((c) => c.report).map((c) => ({ key: `c${c.id}`, at: c.held_at, kind: 'class' as const, title: c.title, sub: [c.course, c.facilitator].filter(Boolean).join(' · '), report: c.report! })),
    ...tutorNotes.map((t) => ({ key: `t${t.id}`, at: t.created_at, kind: 'tutor' as const, title: t.report.topics[0]?.title || 'Session with the AI tutor', sub: [t.course, `${Math.max(1, Math.round(t.seconds / 60))} min`].filter(Boolean).join(' · '), report: t.report })),
    ...officeHours.map((o) => ({ key: `o${o.id}`, at: o.starts_at, kind: 'office' as const, title: o.topic, sub: o.facilitator, report: o.report!, href: `/session-report/${o.id}` })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  if (!items.length) return <p className="rounded-2xl border border-border bg-card p-6 text-ink/70">{empty}</p>;
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {items.map((it, i) => (
          <li key={it.key}>
            <details open={i === 0} className="group rounded-2xl border border-border bg-white p-5">
              <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${KIND[it.kind][1]}`}>{KIND[it.kind][0]}</span>
                <span className="min-w-0 flex-1 font-semibold text-ink">{it.title}</span>
                <span className="text-sm text-ink/55">{new Date(it.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })}</span>
              </summary>
              {it.sub && <p className="mt-1 text-sm text-ink/55">{it.sub}</p>}
              <div className="mt-4">
                <ReportBody r={it.report} />
              </div>
              {it.href && (
                <Link href={it.href} className="mt-4 inline-block text-sm font-semibold text-tan">
                  Full report with everything that was said →
                </Link>
              )}
            </details>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink/50">{AI_WRITTEN}</p>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle, LESSON_TYPE_LABEL, LessonTypeIcon, LockIcon } from '@/components/learn/LessonType';

interface Node {
  id: string;
  title: string;
  slug: string;
  lesson_type: string;
}

interface Week {
  id: string;
  week_number: number;
  title: string;
  summary: string;
  is_final_assessment: boolean;
}

/** The course outline: one card per week, opening to its lessons with type, done and locked states. */
export function ProgramSyllabus({
  weeks,
  nodesByWeek,
  completedIds,
  lockedIds,
  currentId,
}: {
  weeks: Week[];
  nodesByWeek: Record<string, Node[]>;
  completedIds: string[];
  lockedIds: string[];
  currentId?: string | null;
}) {
  const completed = new Set(completedIds);
  const locked = new Set(lockedIds);
  // Open the week the learner is in (or the first week).
  const startWeek = weeks.find((w) => (nodesByWeek[w.id] ?? []).some((n) => n.id === currentId))?.id ?? weeks[0]?.id ?? null;
  const [open, setOpen] = useState<Set<string>>(new Set(startWeek ? [startWeek] : []));
  const toggle = (id: string) => setOpen((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])));

  return (
    <div className="space-y-4">
      {weeks.map((week) => {
        const weekNodes = nodesByWeek[week.id] ?? [];
        const isOpen = open.has(week.id);
        const done = weekNodes.filter((n) => completed.has(n.id)).length;
        const all = weekNodes.length > 0 && done === weekNodes.length;
        const pct = weekNodes.length ? Math.round((done / weekNodes.length) * 100) : 0;

        return (
          <section key={week.id} className={`overflow-hidden rounded-3xl border bg-white transition-shadow ${isOpen ? 'border-gold/60 shadow-sm' : 'border-border'}`}>
            <button type="button" onClick={() => toggle(week.id)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-5 py-5 text-left sm:px-6">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-serif text-lg font-semibold ${
                  all ? 'bg-gold text-ink' : week.is_final_assessment ? 'bg-ink text-gold' : 'bg-card text-ink'
                }`}
              >
                {week.is_final_assessment ? '★' : week.week_number}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-tan">{week.is_final_assessment ? 'Final assessment' : `Week ${week.week_number}`}</span>
                <span className="block font-serif text-lg font-semibold leading-snug text-ink">{week.title}</span>
                {weekNodes.length === 0 && !week.is_final_assessment && (
                  <span className="mt-1.5 inline-block rounded-full bg-ink/5 px-2.5 py-0.5 text-xs font-semibold text-ink/50">Being written</span>
                )}
                {weekNodes.length > 0 && (
                  <span className="mt-2 flex items-center gap-2">
                    <span className="h-1.5 w-28 overflow-hidden rounded-full bg-border">
                      <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="text-xs text-ink/50">
                      {done}/{weekNodes.length} lessons
                    </span>
                  </span>
                )}
              </span>
              <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 text-ink/40 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {isOpen && (
              <div className="border-t border-border bg-[#fdfaf4]">
                {week.summary && <p className="px-5 pb-2 pt-4 text-sm leading-relaxed text-ink/65 sm:px-6">{week.summary}</p>}
                {weekNodes.length > 0 ? (
                  <ol className="px-2 pb-3 sm:px-3">
                    {weekNodes.map((node) => {
                      const isLocked = locked.has(node.id);
                      const isDone = completed.has(node.id);
                      const isCurrent = node.id === currentId;
                      const row = (
                        <span
                          className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${isCurrent ? 'bg-gold/15' : ''} ${isLocked ? 'text-ink/35' : 'hover:bg-white'}`}
                        >
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isLocked ? 'bg-ink/[0.04]' : 'bg-white text-amber ring-1 ring-border'}`}>
                            {isLocked ? <LockIcon /> : <LessonTypeIcon type={node.lesson_type} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block font-medium ${isLocked ? '' : 'text-ink'}`}>{node.title}</span>
                            <span className="text-xs text-ink/45">{LESSON_TYPE_LABEL[node.lesson_type] ?? 'Lesson'}</span>
                          </span>
                          {isDone ? (
                            <CheckCircle />
                          ) : isCurrent ? (
                            <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">Continue</span>
                          ) : null}
                        </span>
                      );
                      return (
                        <li key={node.id}>
                          {isLocked ? (
                            <span title="Finish the earlier lessons to open this one" className="block cursor-not-allowed">
                              {row}
                            </span>
                          ) : (
                            <Link href={`/learn/${node.slug}`} className="block">
                              {row}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="px-6 pb-5 text-sm italic text-ink/45">These lessons are being written and will open as learners reach this week.</p>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

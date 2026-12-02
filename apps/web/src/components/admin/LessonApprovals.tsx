'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type ApprovalLesson = { id: string; externalId: string; title: string; slug: string; isTest: boolean; status: string };
export type ApprovalCourse = { id: string; title: string; weeks: { id: string; label: string; lessons: ApprovalLesson[] }[] };

const isDraft = (l: ApprovalLesson) => l.status === 'draft';

/** Approve lessons in bulk: a whole course, a whole week, or the ticked ones. */
export function LessonApprovals({ courses }: { courses: ApprovalCourse[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);

  async function setStatus(ids: string[], status: 'reviewed' | 'draft', key: string, what: string) {
    if (!ids.length) return;
    if (status === 'draft' && !confirm(`Hide ${what} from learners again?`)) return;
    setBusy(key);
    setMessage(null);
    const res = await fetch('/api/admin/lessons/status', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, status }) });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setMessage({ text: data.error ?? 'That did not work. Try again.', good: false });
    setPicked(new Set());
    setMessage({
      text: status === 'reviewed' ? `Approved ${data.changed} lesson(s): learners can now see ${what}.` : `${data.changed} lesson(s) are back to draft (staff only).`,
      good: true,
    });
    router.refresh();
  }

  const toggle = (ids: string[], on: boolean) =>
    setPicked((p) => {
      const n = new Set(p);
      ids.forEach((i) => (on ? n.add(i) : n.delete(i)));
      return n;
    });

  const allDrafts = courses.flatMap((c) => c.weeks.flatMap((w) => w.lessons.filter(isDraft)));
  const pickedIds = [...picked];

  // One course and one week on screen at a time: start where approvals are waiting.
  const firstDraftCourse = courses.find((c) => c.weeks.some((w) => w.lessons.some(isDraft))) ?? courses[0];
  const [courseId, setCourseId] = useState(firstDraftCourse?.id);
  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const firstDraftWeek = (c: ApprovalCourse) => Math.max(0, c.weeks.findIndex((w) => w.lessons.some(isDraft)));
  const [weekPick, setWeekPick] = useState(() => (firstDraftCourse ? firstDraftWeek(firstDraftCourse) : 0));
  const pickCourse = (id: string) => {
    setCourseId(id);
    const c = courses.find((x) => x.id === id);
    setWeekPick(c ? firstDraftWeek(c) : 0);
  };
  const setWeek = (i: number) => setWeekPick(i);

  if (!courses.length || !course) return <p className="text-ink/60">No hub lessons are loaded yet.</p>;

  const weekIndex = Math.min(weekPick, course.weeks.length - 1);
  const week = course.weeks[weekIndex];
  const weekDrafts = week.lessons.filter(isDraft);
  const weekIds = week.lessons.map((l) => l.id);
  const courseDrafts = course.weeks.flatMap((w) => w.lessons.filter(isDraft));

  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 px-5 py-4 backdrop-blur">
        <p className="min-w-0 flex-1 text-sm text-ink">
          {allDrafts.length ? (
            <>
              <b>{allDrafts.length}</b> lesson(s) waiting for approval.
            </>
          ) : (
            'Every lesson is approved and visible to learners.'
          )}
          {pickedIds.length > 0 && <span className="text-ink/60"> · {pickedIds.length} ticked</span>}
        </p>
        {pickedIds.length > 0 && (
          <>
            <button type="button" disabled={busy !== null} onClick={() => setStatus(pickedIds, 'reviewed', 'picked', 'the ticked lessons')} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
              {busy === 'picked' ? 'Saving…' : `Approve ticked (${pickedIds.length})`}
            </button>
            <button type="button" disabled={busy !== null} onClick={() => setStatus(pickedIds, 'draft', 'picked-draft', 'the ticked lessons')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40">
              Back to draft
            </button>
          </>
        )}
        <button
          type="button"
          disabled={!allDrafts.length || busy !== null}
          onClick={() => setStatus(allDrafts.map((l) => l.id), 'reviewed', 'all', 'every lesson')}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink disabled:opacity-40"
        >
          {busy === 'all' ? 'Approving…' : `Approve all drafts${allDrafts.length ? ` (${allDrafts.length})` : ''}`}
        </button>
      </div>
      {message && <p className={`rounded-xl px-4 py-3 text-sm font-medium ${message.good ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-800'}`}>{message.text}</p>}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Courses">
        {courses.map((c) => {
          const n = c.weeks.reduce((k, w) => k + w.lessons.filter(isDraft).length, 0);
          const on = c.id === course.id;
          return (
            <button key={c.id} type="button" role="tab" aria-selected={on} onClick={() => pickCourse(c.id)} className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
              {c.title}
              {n > 0 ? <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${on ? 'bg-gold text-ink' : 'bg-amber/15 text-ink'}`}>{n}</span> : <span className="ml-1.5 opacity-60">✓</span>}
            </button>
          );
        })}
      </div>

      <section className="rounded-3xl border border-border bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold text-ink">{course.title}</h2>
          <button
            type="button"
            disabled={!courseDrafts.length || busy !== null}
            onClick={() => setStatus(courseDrafts.map((l) => l.id), 'reviewed', `c-${course.id}`, `all of ${course.title}`)}
            className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
          >
            {busy === `c-${course.id}` ? 'Approving…' : courseDrafts.length ? `Approve whole course (${courseDrafts.length})` : 'All approved'}
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-card/60 px-5 py-3" role="tablist" aria-label="Weeks">
          {course.weeks.map((w, i) => {
            const n = w.lessons.filter(isDraft).length;
            const on = i === weekIndex;
            return (
              <button key={w.id} type="button" role="tab" aria-selected={on} title={w.label} onClick={() => setWeek(i)} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${on ? 'bg-gold text-ink' : 'text-ink/65 hover:bg-white hover:text-ink'}`}>
                {w.label.split(':')[0]}
                {n > 0 && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber align-middle" aria-label={`${n} waiting`} />}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 px-5 py-3">
          <label className="flex min-w-0 flex-1 items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" checked={weekIds.length > 0 && weekIds.every((i) => picked.has(i))} onChange={(e) => toggle(weekIds, e.target.checked)} className="h-4 w-4 accent-[#E8A93C]" />
            {week.label}
            <span className="font-normal text-ink/50">{weekDrafts.length ? `${weekDrafts.length} of ${week.lessons.length} waiting` : 'all approved'}</span>
          </label>
          {weekDrafts.length > 0 && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => setStatus(weekDrafts.map((l) => l.id), 'reviewed', `w-${week.id}`, week.label)}
              className="rounded-full border border-ink/30 px-3 py-1 text-xs font-semibold text-ink hover:border-gold disabled:opacity-40"
            >
              {busy === `w-${week.id}` ? 'Approving…' : 'Approve week'}
            </button>
          )}
        </div>
        <ul className="divide-y divide-border border-t border-border">
          {week.lessons.map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-5 py-2.5">
              <input type="checkbox" checked={picked.has(l.id)} onChange={(e) => toggle([l.id], e.target.checked)} className="h-4 w-4 accent-[#E8A93C]" aria-label={`Tick ${l.title}`} />
              <div className="min-w-0 flex-1">
                <a href={`/learn/${l.slug}`} target="_blank" rel="noreferrer" className="font-medium text-ink hover:text-amber">
                  {l.title}
                </a>
                <span className="ml-2 text-xs text-ink/45">
                  {l.externalId}
                  {l.isTest ? ' · test' : ''}
                </span>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isDraft(l) ? 'bg-amber/15 text-ink' : 'bg-emerald-50 text-emerald-800'}`}>{isDraft(l) ? 'Draft' : 'Approved'}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3 rounded-b-3xl border-t border-border bg-card/60 px-5 py-3 text-sm">
          <button type="button" disabled={weekIndex === 0} onClick={() => setWeek(weekIndex - 1)} className="rounded-lg border border-border bg-white px-3 py-1.5 font-semibold text-ink hover:border-gold disabled:opacity-35">
            ← {weekIndex > 0 ? course.weeks[weekIndex - 1].label.split(':')[0] : 'Prev'}
          </button>
          <span className="flex-1 text-center text-ink/60">
            {weekIndex + 1} of {course.weeks.length}
          </span>
          <button type="button" disabled={weekIndex >= course.weeks.length - 1} onClick={() => setWeek(weekIndex + 1)} className="rounded-lg border border-border bg-white px-3 py-1.5 font-semibold text-ink hover:border-gold disabled:opacity-35">
            {weekIndex < course.weeks.length - 1 ? course.weeks[weekIndex + 1].label.split(':')[0] : 'Next'} →
          </button>
        </div>
      </section>
    </div>
  );
}

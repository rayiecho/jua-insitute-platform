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

  if (!courses.length) return <p className="text-ink/60">No hub lessons are loaded yet.</p>;

  return (
    <div className="space-y-8">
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

      {courses.map((c) => {
        const courseDrafts = c.weeks.flatMap((w) => w.lessons.filter(isDraft));
        return (
          <section key={c.id} className="rounded-3xl border border-border bg-white">
            <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
              <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold text-ink">{c.title}</h2>
              <button
                type="button"
                disabled={!courseDrafts.length || busy !== null}
                onClick={() => setStatus(courseDrafts.map((l) => l.id), 'reviewed', `c-${c.id}`, `all of ${c.title}`)}
                className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
              >
                {busy === `c-${c.id}` ? 'Approving…' : courseDrafts.length ? `Approve whole course (${courseDrafts.length})` : 'All approved'}
              </button>
            </div>
            {c.weeks.map((w) => {
              const weekDrafts = w.lessons.filter(isDraft);
              const ids = w.lessons.map((l) => l.id);
              const allPicked = ids.every((i) => picked.has(i));
              return (
                <div key={w.id} className="border-b border-border last:border-b-0">
                  <div className="flex flex-wrap items-center gap-3 bg-card/60 px-5 py-2.5">
                    <label className="flex min-w-0 flex-1 items-center gap-3 text-sm font-semibold text-ink">
                      <input type="checkbox" checked={allPicked} onChange={(e) => toggle(ids, e.target.checked)} className="h-4 w-4 accent-[#E8A93C]" />
                      {w.label}
                      <span className="font-normal text-ink/50">
                        {weekDrafts.length ? `${weekDrafts.length} of ${w.lessons.length} waiting` : 'all approved'}
                      </span>
                    </label>
                    {weekDrafts.length > 0 && (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setStatus(weekDrafts.map((l) => l.id), 'reviewed', `w-${w.id}`, w.label)}
                        className="rounded-full border border-ink/30 px-3 py-1 text-xs font-semibold text-ink hover:border-gold disabled:opacity-40"
                      >
                        {busy === `w-${w.id}` ? 'Approving…' : 'Approve week'}
                      </button>
                    )}
                  </div>
                  <ul className="divide-y divide-border">
                    {w.lessons.map((l) => (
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
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isDraft(l) ? 'bg-amber/15 text-ink' : 'bg-emerald-50 text-emerald-800'}`}>
                          {isDraft(l) ? 'Draft' : 'Approved'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

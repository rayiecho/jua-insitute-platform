'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PagerBar, usePaged } from './Pager';

export type HubVideoRow = {
  id: string;
  externalId: string;
  courseId: string;
  /** Tests have no video. */
  isTest: boolean;
  title: string;
  slug: string;
  week: number | null;
  status: string;
  videoUrl: string | null;
  youtubeUrl: string | null;
  job: { id: string; status: string; error: string | null } | null;
};

export type YouTubeState = { configured: boolean; channel: string | null; notice: string | null };

const JOB_LABEL: Record<string, string> = { queued: 'Waiting to start…', running: 'Building…', succeeded: 'Done', failed: 'Failed' };

/** Hub lessons (content/courses/**): one Generate button per lesson, plus "Generate all missing". */
export function HubVideoPanel({ rows, courses, youtube }: { rows: HubVideoRow[]; courses: { id: string; title: string }[]; youtube: YouTubeState }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const missing = rows.filter((r) => !r.videoUrl && !r.isTest).length;
  const inFlight = rows.some((r) => r.job && ['queued', 'running'].includes(r.job.status));

  // While anything is building, refresh every 20 seconds to show progress.
  useEffect(() => {
    if (!inFlight) return;
    const t = setInterval(() => router.refresh(), 20_000);
    return () => clearInterval(t);
  }, [inFlight, router]);

  async function generate(body: object, key: string) {
    setBusy(key);
    setMessage(null);
    const res = await fetch('/api/admin/videos/hub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    setMessage(data.message ?? data.error ?? null);
    router.refresh();
  }

  // One course at a time, a page at a time.
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const courseRows = rows.filter((r) => r.courseId === courseId);
  const { items: shown, bar } = usePaged(courseRows, courseId);

  const [privacy, setPrivacy] = useState<'unlisted' | 'public'>('unlisted');
  const [posted, setPosted] = useState<Record<string, string>>({});

  async function postYouTube(row: HubVideoRow) {
    setBusy(`yt-${row.id}`);
    setMessage(`Uploading “${row.title}” to YouTube… this takes up to a minute.`);
    const res = await fetch('/api/admin/videos/post-youtube', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId: row.id, privacy }) });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setMessage(data.error ?? 'The upload did not work.');
    setPosted((p) => ({ ...p, [row.id]: data.youtubeUrl }));
    setMessage(`Posted “${row.title}” to YouTube as ${data.privacy}.${data.privacy === 'unlisted' ? ' Check it on YouTube, then switch it to Public there when you are happy.' : ''}`);
  }

  return (
    <section className="mb-10 rounded-3xl border border-border bg-white">
      <div className="flex flex-wrap items-center gap-3 rounded-t-3xl border-b border-border bg-card px-5 py-3 text-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[#c4302b]" fill="currentColor" aria-hidden>
          <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.8 3.1-5.8 3.1z" />
        </svg>
        {!youtube.configured ? (
          <span className="flex-1 text-ink/70">YouTube is not set up yet: the Google keys are missing.</span>
        ) : youtube.channel ? (
          <>
            <span className="flex-1 text-ink">
              Posting to <b>{youtube.channel}</b>
            </span>
            <label className="flex items-center gap-2 text-ink/70">
              New uploads:
              <select value={privacy} onChange={(e) => setPrivacy(e.target.value as 'unlisted' | 'public')} className="rounded-lg border border-border bg-white px-2 py-1 text-ink">
                <option value="unlisted">Unlisted (check first)</option>
                <option value="public">Public</option>
              </select>
            </label>
            <a href="/api/admin/youtube/connect" className="font-semibold text-tan hover:text-ink">Change channel</a>
          </>
        ) : (
          <>
            <span className="flex-1 text-ink/70">Connect the Jua YouTube channel once, then post any lesson video with one click.</span>
            <a href="/api/admin/youtube/connect" className="rounded-full bg-ink px-4 py-2 font-semibold text-white">Connect YouTube</a>
          </>
        )}
      </div>
      {youtube.notice && <p className="border-b border-border px-5 py-3 text-sm font-medium text-ink">{youtube.notice}</p>}
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold text-ink">Hub lesson videos</h2>
          <p className="text-sm text-ink/60">
            Made from each lesson&apos;s video script: animated scenes, narration, captions and music. {missing ? `${missing} lesson(s) have no video yet.` : 'Every lesson has a video.'}
          </p>
        </div>
        <button type="button" disabled={!missing || busy !== null} onClick={() => generate({ missing: true }, 'all')} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-40">
          {busy === 'all' ? 'Starting…' : `Generate all missing${missing ? ` (${missing})` : ''}`}
        </button>
      </div>
      {message && <p className="border-b border-border bg-card px-5 py-3 text-sm text-ink">{message}</p>}
      <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-card/60 px-5 py-3" role="tablist" aria-label="Courses">
        {courses.map((c) => {
          const list = rows.filter((r) => r.courseId === c.id);
          const none = list.filter((r) => !r.videoUrl && !r.isTest).length;
          const on = c.id === courseId;
          return (
            <button key={c.id} type="button" role="tab" aria-selected={on} onClick={() => setCourseId(c.id)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border hover:text-ink'}`}>
              {c.title}
              <span className="ml-1.5 opacity-60">{none ? `${none} missing` : '✓'}</span>
            </button>
          );
        })}
      </div>
      <div className="divide-y divide-border">
        {shown.map((r) => {
          const job = r.job;
          const active = job && ['queued', 'running'].includes(job.status);
          return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wide text-ink/45">{r.week != null ? `Week ${r.week}` : ''}</span>
              <div className="min-w-0 flex-1">
                <a href={`/learn/${r.slug}`} className="font-medium text-ink hover:text-amber">
                  {r.title}
                </a>
                <p className="text-xs text-ink/50">
                  {r.externalId} · {r.status === 'draft' ? 'draft (staff only)' : 'visible to learners'}
                  {job?.status === 'failed' && job.error ? ` · last attempt failed: ${job.error}` : ''}
                </p>
              </div>
              {active ? (
                <span className="rounded-full bg-gold/20 px-3 py-1.5 text-xs font-semibold text-ink">{JOB_LABEL[job!.status]}</span>
              ) : r.videoUrl ? (
                <a href={r.videoUrl} target="_blank" rel="noreferrer" className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                  ▶ Watch
                </a>
              ) : (
                <span className="rounded-full bg-ink/5 px-3 py-1.5 text-xs font-semibold text-ink/55">{r.isTest ? 'Test: no video' : 'No video'}</span>
              )}
              {(posted[r.id] ?? r.youtubeUrl) ? (
                <a href={posted[r.id] ?? r.youtubeUrl!} target="_blank" rel="noreferrer" className="rounded-full bg-[#fdecea] px-3 py-1.5 text-xs font-semibold text-[#a3261f]">
                  On YouTube ↗
                </a>
              ) : (
                r.videoUrl &&
                youtube.channel && (
                  <button type="button" disabled={busy !== null} onClick={() => postYouTube(r)} className="rounded-full border border-[#e9b3ae] px-4 py-1.5 text-sm font-semibold text-[#a3261f] hover:bg-[#fdecea] disabled:opacity-40">
                    {busy === `yt-${r.id}` ? 'Uploading…' : 'Post to YouTube'}
                  </button>
                )
              )}
              {!r.isTest && <button type="button" disabled={Boolean(active) || busy !== null} onClick={() => generate({ nodeIds: [r.id] }, r.id)} className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-ink hover:border-gold disabled:opacity-40">
                {busy === r.id ? 'Starting…' : r.videoUrl ? 'Re-generate' : 'Generate'}
              </button>}
            </div>
          );
        })}
      </div>
      <PagerBar {...bar} noun="lessons" />
    </section>
  );
}

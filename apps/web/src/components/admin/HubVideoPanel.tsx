'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export type HubVideoRow = {
  id: string;
  externalId: string;
  title: string;
  slug: string;
  week: number | null;
  status: string;
  videoUrl: string | null;
  job: { id: string; status: string; error: string | null } | null;
};

const JOB_LABEL: Record<string, string> = { queued: 'Waiting to start…', running: 'Building…', succeeded: 'Done', failed: 'Failed' };

/** Hub lessons (content/courses/**): one Generate button per lesson, plus "Generate all missing". */
export function HubVideoPanel({ rows }: { rows: HubVideoRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const missing = rows.filter((r) => !r.videoUrl).length;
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

  return (
    <section className="mb-10 rounded-3xl border border-border bg-white">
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
      <div className="divide-y divide-border">
        {rows.map((r) => {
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
                <span className="rounded-full bg-ink/5 px-3 py-1.5 text-xs font-semibold text-ink/55">No video</span>
              )}
              <button type="button" disabled={Boolean(active) || busy !== null} onClick={() => generate({ nodeIds: [r.id] }, r.id)} className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-ink hover:border-gold disabled:opacity-40">
                {busy === r.id ? 'Starting…' : r.videoUrl ? 'Re-generate' : 'Generate'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

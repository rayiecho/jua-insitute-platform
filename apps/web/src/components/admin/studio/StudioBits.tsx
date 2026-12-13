'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type Asset = { id: string; key: string; url: string; title: string; kind: string; mime: string | null; size_bytes: number | null; tags: string[]; course_id: string | null; in_library: boolean; created_at: string };

const PART = 8 * 1024 * 1024;
async function post(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? 'That did not work.');
  return d;
}

/** Upload one file to the media library (R2), in 8 MB parts. */
export async function uploadFile(file: File, meta: { title?: string; course_id?: string | null; in_library?: boolean; announce?: boolean }, onProgress: (pct: number) => void): Promise<Asset> {
  const mime = file.type || 'application/octet-stream';
  const { key, uploadId } = await post('/api/admin/media', { action: 'start', name: file.name, mime });
  const parts: { partNumber: number; etag: string }[] = [];
  const total = Math.max(1, Math.ceil(file.size / PART));
  try {
    for (let i = 0; i < total; i++) {
      const blob = file.slice(i * PART, (i + 1) * PART);
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        const res = await fetch(`/api/admin/media/part?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&part=${i + 1}`, { method: 'PUT', body: blob }).catch(() => null);
        if (res?.ok) {
          parts.push((await res.json()).part);
          ok = true;
        }
      }
      if (!ok) throw new Error('The upload stopped. Check your internet and try again.');
      onProgress(Math.round(((i + 1) / total) * 100));
    }
    const { asset } = await post('/api/admin/media', { action: 'complete', key, uploadId, parts, name: file.name, mime, size: file.size, ...meta });
    return asset;
  } catch (e) {
    await post('/api/admin/media', { action: 'abort', key, uploadId }).catch(() => undefined);
    throw e;
  }
}

export const sizeLabel = (n: number | null) => (n == null ? '' : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export const KIND_ICON: Record<string, string> = { video: '🎬', pdf: '📄', image: '🖼️', audio: '🎧', document: '📝', other: '📦' };

/** Move a lesson to another week (programme page). */
export function StudioMoveTo({ id, weeks }: { id: string; weeks: { id: string; label: string }[] }) {
  const router = useRouter();
  if (!weeks.length) return null;
  return (
    <select
      aria-label="Move to week"
      defaultValue=""
      onChange={async (e) => {
        if (!e.target.value) return;
        await post('/api/admin/studio', { action: 'move_lesson', id, week_id: e.target.value }).catch((err) => alert(err.message));
        router.refresh();
      }}
      className="rounded-lg border border-border bg-white px-2 py-1 text-xs text-ink/70"
    >
      <option value="">Move to…</option>
      {weeks.map((w) => (
        <option key={w.id} value={w.id}>
          {w.label}
        </option>
      ))}
    </select>
  );
}

/** Pick (or upload) a file from the media library. */
export function MediaPicker({ kinds, onPick, onClose }: { kinds?: string[]; onPick: (a: Asset) => void; onClose: () => void }) {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [q, setQ] = useState('');
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    fetch('/api/admin/media')
      .then((r) => r.json())
      .then((d) => setAssets(d.assets ?? []))
      .catch(() => setAssets([]));
  }, []);
  const list = (assets ?? []).filter((a) => (!kinds || kinds.includes(a.kind)) && (!q || a.title.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <p className="font-serif text-xl font-semibold text-ink">Choose a file</p>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="ml-auto rounded-full border border-border px-4 py-1.5 text-sm" />
          <button type="button" onClick={() => input.current?.click()} className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink">
            ⬆ Upload new
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className="text-xl text-ink/60">
            ✕
          </button>
          <input
            ref={input}
            type="file"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setErr('');
              setPct(0);
              try {
                const a = await uploadFile(f, {}, setPct);
                onPick(a);
              } catch (x) {
                setErr((x as Error).message);
              } finally {
                setPct(null);
              }
            }}
          />
        </div>
        {pct !== null && (
          <div className="px-4 pt-3">
            <div className="h-2 overflow-hidden rounded-full bg-card">
              <div className="h-full bg-gold transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-xs text-ink/60">Uploading… {pct}%</p>
          </div>
        )}
        {err && <p className="mx-4 mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        <div className="grid flex-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2">
          {assets === null && <p className="text-sm text-ink/55">Loading…</p>}
          {assets !== null && !list.length && <p className="text-sm text-ink/55">Nothing here yet: upload a file.</p>}
          {list.map((a) => (
            <button key={a.id} type="button" onClick={() => onPick(a)} className="flex items-center gap-3 rounded-2xl border border-border p-3 text-left hover:border-gold">
              <span className="text-2xl" aria-hidden>
                {KIND_ICON[a.kind] ?? '📦'}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{a.title}</span>
                <span className="text-xs text-ink/55">
                  {a.kind} · {sizeLabel(a.size_bytes)}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

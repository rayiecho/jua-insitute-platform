'use client';

import { useRef, useState } from 'react';
import { KIND_ICON, sizeLabel, uploadFile, type Asset } from './StudioBits';

async function post(body: object) {
  const res = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? 'That did not work.');
  return d;
}

export function MediaLibrary({ initial, courses }: { initial: Asset[]; courses: { id: string; title: string }[] }) {
  const [assets, setAssets] = useState<Asset[]>(initial);
  const [queue, setQueue] = useState<{ name: string; pct: number; err?: string }[]>([]);
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const [course, setCourse] = useState('');
  const [announce, setAnnounce] = useState(true);
  const [copied, setCopied] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList) => {
    for (const f of Array.from(files)) {
      setQueue((x) => [...x, { name: f.name, pct: 0 }]);
      try {
        const a = await uploadFile(f, { course_id: course || null, announce }, (pct) => setQueue((x) => x.map((y) => (y.name === f.name ? { ...y, pct } : y))));
        setAssets((x) => [a, ...x]);
        setQueue((x) => x.filter((y) => y.name !== f.name));
      } catch (e) {
        setQueue((x) => x.map((y) => (y.name === f.name ? { ...y, err: (e as Error).message } : y)));
      }
    }
  };
  const update = async (a: Asset, patch: Partial<Asset>) => {
    setAssets((x) => x.map((y) => (y.id === a.id ? { ...y, ...patch } : y)));
    await post({ action: 'update', id: a.id, ...patch }).catch((e) => alert(e.message));
  };
  const list = assets.filter((a) => (kind === 'all' || a.kind === kind) && (!q || a.title.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length) void upload(e.dataTransfer.files);
        }}
        className="rounded-3xl border-2 border-dashed border-gold/60 bg-gold/5 p-6 text-center"
      >
        <p className="font-serif text-xl font-semibold text-ink">Drop files here, or</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => input.current?.click()} className="rounded-full bg-gold px-5 py-2.5 font-semibold text-ink">
            ⬆ Choose files
          </button>
          <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Programme" className="rounded-full border border-border bg-white px-3 py-2 text-sm">
            <option value="">For any programme</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm text-ink ring-1 ring-border">
            <input type="checkbox" checked={announce} onChange={(e) => setAnnounce(e.target.checked)} className="accent-[#C97A2B]" />
            Tell learners (notification and pop-up)
          </label>
        </div>
        <p className="mt-2 text-xs text-ink/55">Videos, PDFs, pictures, audio and documents. Large videos upload in parts, so a slow connection is fine.</p>
        <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && void upload(e.target.files)} />
      </div>
      {queue.map((u) => (
        <div key={u.name} className="rounded-2xl border border-border bg-white p-3 text-sm">
          <div className="flex justify-between">
            <span className="truncate font-semibold text-ink">{u.name}</span>
            <span className={u.err ? 'text-red-700' : 'text-ink/60'}>{u.err ?? `${u.pct}%`}</span>
          </div>
          {!u.err && (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
              <div className="h-full bg-gold transition-all" style={{ width: `${u.pct}%` }} />
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'video', 'pdf', 'image', 'audio', 'document', 'other'].map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${kind === k ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {k} {k === 'all' ? assets.length : assets.filter((a) => a.kind === k).length}
          </button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="ml-auto rounded-full border border-border px-4 py-1.5 text-sm" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="rounded-2xl border border-border bg-white p-4">
            <div className="flex items-start gap-3">
              {a.kind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url} alt="" className="h-14 w-14 rounded-xl object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-card text-3xl" aria-hidden>
                  {KIND_ICON[a.kind] ?? '📦'}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <input defaultValue={a.title} onBlur={(e) => e.target.value !== a.title && update(a, { title: e.target.value })} aria-label="Title" className="w-full rounded-lg border border-transparent px-1 font-semibold text-ink hover:border-border focus:border-gold" />
                <p className="px-1 text-xs text-ink/55">
                  {a.kind} · {sizeLabel(a.size_bytes)} · {new Date(a.created_at).toLocaleDateString('en-GB')}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <select value={a.course_id ?? ''} onChange={(e) => update(a, { course_id: e.target.value || null })} aria-label="Programme" className="rounded-lg border border-border px-2 py-1">
                <option value="">Any programme</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={a.in_library} onChange={(e) => update(a, { in_library: e.target.checked })} className="accent-amber" /> In Resources
              </label>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(a.url);
                  setCopied(a.id);
                }}
                className="font-semibold text-tan"
              >
                {copied === a.id ? 'Link copied ✓' : 'Copy link'}
              </button>
              <a href={a.url} target="_blank" rel="noreferrer" className="font-semibold text-tan">
                Open ↗
              </a>
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(`Delete “${a.title}”? Lessons that use it will show a broken file.`)) return;
                  await post({ action: 'delete', id: a.id }).catch((e) => alert(e.message));
                  setAssets((x) => x.filter((y) => y.id !== a.id));
                }}
                className="ml-auto font-semibold text-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {!list.length && <p className="text-sm text-ink/55">No files yet.</p>}
      </div>
    </div>
  );
}

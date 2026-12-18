'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btn, btnGhost, field } from '@/components/portal/styles';
import type { KitItem } from '@/lib/team';

const API = '/api/admin/marketing';
const PART = 8 * 1024 * 1024;

async function post(body: object) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? 'That did not work.');
  return d as { message?: string; key?: string; uploadId?: string };
}

/** Upload one poster or video to the team page, in 8 MB parts. */
async function upload(file: File, meta: { title: string; caption: string }, onProgress: (pct: number) => void) {
  const mime = file.type;
  const { key, uploadId } = await post({ action: 'kit_start', name: file.name, mime });
  const parts: { partNumber: number; etag: string }[] = [];
  const total = Math.max(1, Math.ceil(file.size / PART));
  try {
    for (let i = 0; i < total; i++) {
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        const res = await fetch(`${API}/part?key=${encodeURIComponent(key!)}&uploadId=${encodeURIComponent(uploadId!)}&part=${i + 1}`, { method: 'PUT', body: file.slice(i * PART, (i + 1) * PART) }).catch(() => null);
        if (res?.ok) {
          parts.push((await res.json()).part);
          ok = true;
        }
      }
      if (!ok) throw new Error('The upload stopped. Check your internet and try again.');
      onProgress(Math.round(((i + 1) / total) * 100));
    }
    return await post({ action: 'kit_complete', key, uploadId, parts, name: file.name, mime, ...meta });
  } catch (e) {
    await post({ action: 'kit_abort', key, uploadId }).catch(() => undefined);
    throw e;
  }
}

const HINT = 'Write {link} where the link to apply goes. Each lead’s copy shows their own link there (or at the end, if you leave it out).';

/** Admin → Marketing team: add posters and videos (or a finished ad) to the team page, and edit or remove them. */
export function MarketingKit({ items, ads }: { items: KitItem[]; ads: { id: string; title: string }[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [adId, setAdId] = useState('');
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const run = async (fn: () => Promise<{ message?: string }>) => {
    setMsg(null);
    try {
      const r = await fn();
      setMsg({ t: r.message ?? 'Done.', ok: true });
      router.refresh();
      return true;
    } catch (e) {
      setMsg({ t: (e as Error).message, ok: false });
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-border bg-white p-5 lg:grid-cols-2">
        <div className="space-y-3">
          <p className="font-semibold text-ink">Add a poster or video</p>
          <input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Title, e.g. Cohort 1 poster: Jua comes to your village" className={field} />
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={1500} rows={4} placeholder="The message to post with it" className={field} />
          <p className="text-xs text-ink/55">{HINT}</p>
          <button
            type="button"
            disabled={!file || pct !== null}
            className={btn}
            onClick={async () => {
              setPct(0);
              const done = await run(() => upload(file!, { title, caption }, setPct));
              setPct(null);
              if (done) {
                setFile(null);
                setTitle('');
                setCaption('');
              }
            }}
          >
            {pct !== null ? `Uploading… ${pct}%` : 'Upload to the team page'}
          </button>
        </div>
        <div className="space-y-3">
          <p className="font-semibold text-ink">Or add a finished ad from the Ad studio</p>
          <select value={adId} onChange={(e) => setAdId(e.target.value)} className={field}>
            <option value="">{ads.length ? 'Choose a finished ad' : 'No finished ads yet'}</option>
            {ads.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <p className="text-xs text-ink/55">Adds its tall and wide videos and its picture. Write the message below.</p>
          <button type="button" disabled={!adId} className={btnGhost} onClick={async () => (await run(() => post({ action: 'kit_add_ad', ad_id: adId, caption }))) && setAdId('')}>
            Add the ad
          </button>
        </div>
        {msg && (
          <p role="status" className={`text-sm font-semibold lg:col-span-2 ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>
            {msg.t}
          </p>
        )}
      </div>

      {items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((k) => (
            <li key={k.id} className="flex gap-3 rounded-2xl border border-border bg-white p-3">
              <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {k.preview ? <img src={k.preview} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-2xl">🎬</span>}
              </div>
              {editing === k.id ? (
                <form
                  className="min-w-0 flex-1 space-y-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    if (await run(() => post({ action: 'kit_edit', id: k.id, title: f.get('title'), caption: f.get('caption') }))) setEditing(null);
                  }}
                >
                  <input name="title" defaultValue={k.title} maxLength={120} className={`${field} py-1.5 text-sm`} />
                  <textarea name="caption" defaultValue={k.caption} maxLength={1500} rows={4} className={`${field} py-1.5 text-sm`} />
                  <div className="flex gap-2">
                    <button className={`${btn} px-3 py-1.5`}>Save</button>
                    <button type="button" onClick={() => setEditing(null)} className={`${btnGhost} px-3 py-1.5`}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 font-semibold text-ink">{k.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-ink/60">{k.caption || 'No message yet: the team page uses a short standard one.'}</p>
                  <p className="mt-1 text-xs text-ink/45">{k.files.map((f) => f.label).join(' · ')}</p>
                  <div className="mt-auto flex gap-3 pt-2 text-sm font-semibold">
                    <button type="button" onClick={() => setEditing(k.id)} className="text-tan">
                      Edit
                    </button>
                    <button type="button" onClick={() => confirm(`Remove “${k.title}” from the team page?`) && run(() => post({ action: 'kit_remove', id: k.id }))} className="text-red-700">
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

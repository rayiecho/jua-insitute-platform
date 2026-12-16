'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AD_MOTIONS, AD_VOICES, adPrompt } from '@/lib/ads';

export type Scene = { image: string; narration: string; headline: string; motion: string; idea?: string };
export type Ad = { id: string; title: string; scenes: Scene[]; voice: string; music: string; end_line: string; status: string; output: { vertical?: string; wide?: string; poster?: string }; error: string | null };

const post = async (body: Record<string, unknown>) => {
  const r = await fetch('/api/admin/ads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline.' };
  return { ok: Boolean(r?.ok), ...d } as Record<string, unknown> & { ok: boolean; error?: string; message?: string };
};
const field = 'w-full rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none focus:border-gold';
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const secondsFor = (s: Scene) => Math.max(3.4, words(s.narration) / 2.5 + 0.9);

/** "New ad": makes a draft and opens it. */
export function NewAdButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="text-right">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const d = await post({ action: 'create' });
          setBusy(false);
          if (!d.ok) return setErr(d.error ?? 'Could not start an ad.');
          router.push(`/admin/ads/${d.id}`);
        }}
        className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {busy ? 'Starting…' : '+ New ad'}
      </button>
      {err && <p className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  );
}

/** Shrink a photo to a high-quality JPEG (longest side 2160 px) before uploading. */
async function toJpeg(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 2160 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read the picture.'))), 'image/jpeg', 0.92));
}

export function AdEditor({ ad, publicBase }: { ad: Ad; publicBase: string }) {
  const router = useRouter();
  const [title, setTitle] = useState(ad.title);
  const [scenes, setScenes] = useState<Scene[]>(ad.scenes?.length ? ad.scenes : [{ image: '', narration: '', headline: '', motion: 'auto', idea: '' }]);
  const [voice, setVoice] = useState(ad.voice);
  const [music, setMusic] = useState(ad.music);
  const [endLine, setEndLine] = useState(ad.end_line);
  const [status, setStatus] = useState(ad.status);
  const [output, setOutput] = useState(ad.output ?? {});
  const [error, setError] = useState(ad.error);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(-1);
  const [usage, setUsage] = useState<{ connected: boolean; used: number; limit: number; price: number; free?: { left: number; count: number } } | null>(null);
  const [engine, setEngine] = useState<'free' | 'google'>('free');
  const [notSame, setNotSame] = useState<Record<number, boolean>>({});
  useEffect(() => {
    void post({ action: 'usage' }).then((d) => d.ok && setUsage(d as never));
  }, []);
  const design = async (i: number) => {
    const s = scenes[i];
    setBusy(`design-${i}`);
    setMsg('');
    const refs = engine !== 'google' || notSame[i] ? [] : scenes.slice(0, i).map((x) => x.image).filter(Boolean).slice(-3);
    const d = await post({ action: 'design', id: ad.id, idea: s.idea ?? '', vertical: true, refs, engine });
    setBusy('');
    if (!d.ok) return setMsg(d.error ?? 'No picture this time.');
    set(i, { image: String(d.path) });
    void post({ action: 'usage' }).then((x) => x.ok && setUsage(x as never));
    setMsg(d.message ?? 'Designed.');
  };
  const audio = useRef<HTMLAudioElement | null>(null);

  const set = (i: number, patch: Partial<Scene>) => setScenes((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: number) =>
    setScenes((all) => {
      const j = i + d;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const save = useCallback(async () => {
    const d = await post({ action: 'save', id: ad.id, title, scenes, voice, music, end_line: endLine });
    setMsg(d.ok ? 'Saved.' : (d.error ?? 'Not saved.'));
    return d.ok;
  }, [ad.id, title, scenes, voice, music, endLine]);

  // While the ad is being made, check every few seconds.
  useEffect(() => {
    if (!['queued', 'rendering'].includes(status)) return;
    const t = setInterval(async () => {
      const d = await post({ action: 'status', id: ad.id });
      if (d.ok && typeof d.status === 'string') {
        setStatus(d.status);
        setOutput((d.output as Ad['output']) ?? {});
        setError((d.error as string | null) ?? null);
        if (d.status === 'ready' || d.status === 'failed') router.refresh();
      }
    }, 6000);
    return () => clearInterval(t);
  }, [status, ad.id, router]);

  const upload = async (i: number, file: File) => {
    setBusy(`upload-${i}`);
    setMsg('');
    try {
      const blob = await toJpeg(file);
      const u = await post({ action: 'upload_url', id: ad.id });
      if (!u.ok || typeof u.url !== 'string') throw new Error(u.error ?? 'Upload not available.');
      const r = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
      if (!r.ok) throw new Error('The picture did not upload. Try again.');
      set(i, { image: String(u.path) });
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy('');
  };
  const play = (src?: string) => {
    audio.current?.pause();
    if (!src) return;
    audio.current = new Audio(src);
    void audio.current.play().catch(() => undefined);
  };

  const total = scenes.reduce((t, s) => t + secondsFor(s), 0) + 3.5;
  const working = ['queued', 'rendering'].includes(status);
  const sample = AD_VOICES.find((v) => v.id === voice)?.sample;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/ads" className="text-sm font-semibold text-tan">
          ← All ads
        </Link>
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Ad name" className="min-w-0 flex-1 rounded-xl border border-border bg-white px-3 py-2 font-serif text-2xl font-semibold text-ink outline-none focus:border-gold" />
      </div>

      {/* The finished ad */}
      {(output.vertical || working || status === 'failed') && (
        <section className="rounded-3xl border border-border bg-white p-5">
          {working && <p className="font-semibold text-ink">Making the video… about 3 to 6 minutes. You can leave this page; it carries on.</p>}
          {status === 'failed' && <p className="font-semibold text-red-700">It did not finish: {error ?? 'unknown problem'}. Fix it and make the video again.</p>}
          {output.vertical && !working && (
            <div className="flex flex-wrap items-start gap-6">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/50">Tall (TikTok, Reels, Status)</p>
                <video src={output.vertical} poster={output.poster} controls className="h-[480px] rounded-2xl bg-ink" />
                <a href={output.vertical} download className="mt-2 block text-sm font-semibold text-tan">
                  Download tall video
                </a>
              </div>
              <div className="min-w-[280px] flex-1">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/50">Wide (YouTube, Facebook)</p>
                <video src={output.wide} poster={output.poster} controls className="w-full max-w-xl rounded-2xl bg-ink" />
                <a href={output.wide} download className="mt-2 block text-sm font-semibold text-tan">
                  Download wide video
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {usage && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card px-4 py-2.5 text-sm text-ink/70">
          <span className="font-semibold text-ink">Picture design</span>
          <select value={engine} onChange={(e) => setEngine(e.target.value as 'free' | 'google')} className="rounded-lg border border-border bg-white px-2 py-1">
            <option value="free">Free (Cloudflare FLUX)</option>
            {usage.connected && <option value="google">Best quality, same people (Google, ${usage.price.toFixed(2)} each)</option>}
          </select>
          <span>
            {engine === 'free'
              ? `About ${usage.free?.left ?? 0} free pictures left today (resets at 3 am Kenya time). Describe each picture, then press ✨ Design.`
              : `${usage.used} of ${usage.limit} paid pictures this month (about $${(usage.used * usage.price).toFixed(2)}).`}
          </span>
        </div>
      )}

      {/* Scenes */}
      <section className="space-y-4">
        {scenes.map((s, i) => (
          <div key={i} className="grid gap-4 rounded-3xl border border-border bg-white p-4 md:grid-cols-[180px_1fr]">
            <div>
              <label className={`relative flex aspect-[9/16] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed ${s.image ? 'border-transparent' : 'border-border hover:border-gold'} bg-card text-center text-sm text-ink/55`}>
                {s.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${publicBase}${s.image}`} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="px-3">{busy === `upload-${i}` ? 'Uploading…' : 'Add a picture (tall pictures look best)'}</span>
                )}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(i, e.target.files[0])} />
              </label>
              {s.image && <p className="mt-1 text-center text-xs text-ink/45">Click the picture to change it</p>}
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-ink">Scene {i + 1}</p>
                <div className="flex gap-1 text-sm">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg px-2 py-1 text-ink/60 hover:bg-card disabled:opacity-30" aria-label="Move up">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === scenes.length - 1} className="rounded-lg px-2 py-1 text-ink/60 hover:bg-card disabled:opacity-30" aria-label="Move down">↓</button>
                  <button type="button" onClick={() => setScenes(scenes.filter((_, j) => j !== i))} disabled={scenes.length < 2} className="rounded-lg px-2 py-1 text-ink/60 hover:text-red-700 disabled:opacity-30">Remove</button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input value={s.idea ?? ''} onChange={(e) => set(i, { idea: e.target.value })} placeholder="Picture idea, e.g. a young woman typing on her phone outside the Ogwedhi hub at sunset" className={`${field} min-w-0 flex-1`} />
                <button
                  type="button"
                  disabled={busy !== '' || (s.idea ?? '').trim().length < 8}
                  onClick={() => design(i)}
                  className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
                  title="Designs this picture in the Jua style"
                >
                  {busy === `design-${i}` ? 'Designing… (about 20 s)' : s.image ? '✨ Design again' : '✨ Design this picture'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(adPrompt(s.idea ?? '', true));
                    setCopied(i);
                    setTimeout(() => setCopied(-1), 2000);
                  }}
                  className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold text-ink hover:border-gold"
                  title="Copies a full prompt in the Jua style: paste it into Google Flow or ChatGPT to make the picture"
                >
                  {copied === i ? 'Copied ✓' : 'Copy prompt'}
                </button>
              </div>
              {i > 0 && engine === 'google' && (
                <label className="flex items-center gap-2 text-xs text-ink/60">
                  <input type="checkbox" checked={!notSame[i]} onChange={(e) => setNotSame({ ...notSame, [i]: !e.target.checked })} />
                  Same people as the earlier scenes (keeps your characters looking the same)
                </label>
              )}
              <input value={s.headline} onChange={(e) => set(i, { headline: e.target.value })} maxLength={60} placeholder="Headline on screen (optional, short), e.g. 90 of 100 places are scholarships" className={field} />
              <textarea value={s.narration} onChange={(e) => set(i, { narration: e.target.value })} maxLength={300} rows={2} placeholder="What the voice says in this scene (one or two short sentences)" className={field} />
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <select value={s.motion} onChange={(e) => set(i, { motion: e.target.value })} className="rounded-xl border border-border bg-white px-2 py-1.5">
                  {AD_MOTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                <span className="text-ink/50">about {secondsFor(s).toFixed(0)} seconds</span>
              </div>
            </div>
          </div>
        ))}
        {scenes.length < 12 && (
          <button type="button" onClick={() => setScenes([...scenes, { image: '', narration: '', headline: '', motion: 'auto', idea: '' }])} className="w-full rounded-3xl border-2 border-dashed border-border py-4 text-sm font-semibold text-tan hover:border-gold">
            + Add a scene
          </button>
        )}
      </section>

      {/* Voice, music, ending */}
      <section className="grid gap-4 rounded-3xl border border-border bg-white p-5 md:grid-cols-3">
        <label className="text-sm font-semibold text-ink">
          Voice
          <div className="mt-1 flex gap-2">
            <select value={voice} onChange={(e) => setVoice(e.target.value)} className={field}>
              {AD_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            {sample && (
              <button type="button" onClick={() => play(sample)} className="shrink-0 rounded-full border border-border px-3 text-sm" aria-label="Hear this voice">
                ▶
              </button>
            )}
          </div>
        </label>
        <label className="text-sm font-semibold text-ink">
          Music
          <select value={music} onChange={(e) => setMusic(e.target.value)} className={`${field} mt-1`}>
            <option value="warm">Jua music (warm, soft)</option>
            <option value="none">No music</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          End card line
          <input value={endLine} onChange={(e) => setEndLine(e.target.value)} maxLength={60} className={`${field} mt-1`} />
        </label>
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="text-sm text-ink/60">
          {scenes.length} scene{scenes.length === 1 ? '' : 's'} · about {Math.round(total)} seconds
        </span>
        <span className="flex-1 text-sm font-semibold text-ink">{msg}</span>
        <button type="button" onClick={save} className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink hover:border-gold">
          Save
        </button>
        <button
          type="button"
          disabled={working || busy !== ''}
          onClick={async () => {
            setBusy('render');
            if (await save()) {
              const d = await post({ action: 'render', id: ad.id });
              setMsg(d.ok ? (d.message ?? 'Started.') : (d.error ?? 'Could not start.'));
              if (d.ok) setStatus('queued');
            }
            setBusy('');
          }}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {working ? 'Making the video…' : output.vertical ? 'Make the video again' : 'Make the video'}
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!confirm('Delete this ad?')) return;
            const d = await post({ action: 'delete', id: ad.id });
            if (d.ok) router.push('/admin/ads');
          }}
          className="text-sm font-semibold text-ink/50 hover:text-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

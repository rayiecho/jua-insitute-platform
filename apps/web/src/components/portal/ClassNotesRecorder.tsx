'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btn, field } from './styles';

type Course = { id: string; title: string };
type Phase = 'setup' | 'listening' | 'writing' | 'done';

/**
 * Notes for a class taught on Google Meet. The facilitator shares the Meet tab with its sound, so the
 * notes hear everyone, and the microphone adds their own voice. Sound goes in pieces of 12–28 seconds,
 * cut at a pause, to speech-to-text; silent pieces are never sent and nothing is recorded to keep.
 */
export function ClassNotesRecorder({ courses }: { courses: Course[] }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('setup');
  const [course, setCourse] = useState(courses[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [paste, setPaste] = useState('');
  const [mode, setMode] = useState<'listen' | 'paste'>('listen');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [heard, setHeard] = useState<string[]>([]);
  const [secs, setSecs] = useState(0);
  const [noTabSound, setNoTabSound] = useState(false);
  const stopRef = useRef<() => Promise<void>>(async () => {});
  const idRef = useRef('');

  useEffect(() => {
    if (phase !== 'listening') return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => () => void stopRef.current(), []);

  async function post(body: Record<string, unknown>) {
    const res = await fetch('/api/class-notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = (await res.json().catch(() => ({}))) as { id?: string; error?: string; message?: string };
    if (!res.ok) throw new Error(j.error ?? 'Something went wrong. Please try again.');
    return j;
  }

  async function start() {
    setError('');
    if (!title.trim()) return setError('Please give the class a title first.');
    let tab: MediaStream;
    try {
      // Chrome only shares a tab's sound together with its picture; the picture is dropped at once.
      tab = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch {
      return setError('Sharing was cancelled. Click Start again, choose the Google Meet tab, and tick "Also share tab audio".');
    }
    tab.getVideoTracks().forEach((t) => t.stop());
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null);
    setNoTabSound(!tab.getAudioTracks().length);
    if (!tab.getAudioTracks().length && !mic) return setError('No sound to listen to. Share the Meet tab with "Also share tab audio" ticked, or allow the microphone.');
    let id: string;
    try {
      id = (await post({ action: 'start', course_id: course, title })).id!;
    } catch (e) {
      tab.getTracks().forEach((t) => t.stop());
      mic?.getTracks().forEach((t) => t.stop());
      return setError((e as Error).message);
    }
    idRef.current = id;

    const ctx = new AudioContext();
    const mix = ctx.createMediaStreamDestination();
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    for (const s of [tab, mic]) if (s?.getAudioTracks().length) ctx.createMediaStreamSource(s).connect(mix);
    ctx.createMediaStreamSource(mix.stream).connect(meter);
    const buf = new Float32Array(meter.fftSize);
    const pending = new Set<Promise<unknown>>();
    let rec: MediaRecorder | null = null;
    let began = 0;
    let voiced = 0;
    let quietSince = 0;
    let stopped = false;

    const piece = () => {
      const r = new MediaRecorder(mix.stream);
      const chunks: Blob[] = [];
      const at = Date.now();
      began = at;
      voiced = 0;
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<void>((ok) => {
        r.onstop = () => {
          if (voiced < 4) return ok();
          const f = new FormData();
          f.append('id', id);
          f.append('at', String(at));
          f.append('audio', new Blob(chunks, { type: r.mimeType }));
          const send = async (n = 0): Promise<void> => {
            const res = await fetch('/api/class-notes/lines', { method: 'POST', body: f }).catch(() => null);
            if ((!res || res.status >= 500 || res.status === 429) && n < 2) {
              await new Promise((t) => setTimeout(t, 3000 * (n + 1)));
              return send(n + 1);
            }
            const j = res ? ((await res.json().catch(() => ({}))) as { text?: string }) : {};
            if (j.text) setHeard((h) => [...h.slice(-4), j.text!]);
          };
          void send().finally(ok);
        };
      });
      pending.add(done);
      void done.finally(() => pending.delete(done));
      r.start();
      rec = r;
    };
    piece();
    const tick = setInterval(() => {
      meter.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
      const now = Date.now();
      if (rms > 0.01) {
        voiced++;
        quietSince = now;
      }
      const long = now - began;
      if (!stopped && ((long > 12_000 && now - quietSince > 600) || long > 28_000)) {
        rec?.stop();
        piece();
      }
    }, 100);
    // Ending the share from Chrome's own "Stop sharing" bar ends the notes too.
    tab.getAudioTracks()[0]?.addEventListener('ended', () => void finish());
    stopRef.current = async () => {
      if (stopped) return;
      stopped = true;
      clearInterval(tick);
      if (rec?.state === 'recording') rec.stop();
      await Promise.race([Promise.all([...pending]), new Promise((t) => setTimeout(t, 15_000))]);
      tab.getTracks().forEach((t) => t.stop());
      mic?.getTracks().forEach((t) => t.stop());
      await ctx.close().catch(() => {});
    };
    setSecs(0);
    setPhase('listening');
  }

  async function finish() {
    setPhase('writing');
    await stopRef.current();
    try {
      setMessage((await post({ action: 'finish', id: idRef.current })).message ?? 'The class notes are ready.');
      setPhase('done');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setPhase('done');
    }
  }

  async function sendPaste() {
    setError('');
    if (!title.trim()) return setError('Please give the class a title first.');
    setPhase('writing');
    try {
      setMessage((await post({ action: 'paste', course_id: course, title, text: paste })).message ?? 'The class notes are ready.');
      setPhase('done');
      setPaste('');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setPhase('setup');
    }
  }

  if (phase === 'listening' || (phase === 'writing' && mode === 'listen'))
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-800">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" /> Taking notes · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
          </span>
          <span className="text-sm text-ink/60">{title}</span>
        </div>
        {noTabSound && <p className="rounded-xl bg-gold/20 p-3 text-sm text-ink">The Meet tab&apos;s sound was not shared, so only your own voice is heard. To hear the learners too, end and start again with &quot;Also share tab audio&quot; ticked.</p>}
        <div className="rounded-2xl bg-card p-4 text-sm text-ink/75">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-tan">Last heard</p>
          {heard.length ? heard.map((h, i) => <p key={i}>{h}</p>) : <p className="text-ink/50">Nothing yet. Words appear here every half minute or so.</p>}
        </div>
        <p className="text-sm text-ink/60">Keep this tab open until the class ends. You can switch to the Meet tab to teach.</p>
        <button type="button" disabled={phase === 'writing'} onClick={() => void finish()} className={btn}>
          {phase === 'writing' ? 'Writing the notes…' : 'End class and write the notes'}
        </button>
      </div>
    );

  return (
    <div className="space-y-4">
      {phase === 'done' && message && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-ink">
          Course
          <select value={course} onChange={(e) => setCourse(e.target.value)} className={`${field} mt-1`}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Class title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 3: pricing your product" className={`${field} mt-1`} />
        </label>
      </div>
      <div className="flex gap-2 text-sm">
        {(['listen', 'paste'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 font-semibold ${mode === m ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {m === 'listen' ? 'Listen to the Meet class' : 'Paste a transcript or notes'}
          </button>
        ))}
      </div>
      {mode === 'listen' ? (
        <div className="space-y-3 text-sm text-ink/75">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Open your Google Meet class in another tab of Chrome or Edge on a computer.</li>
            <li>
              At the start of class, tell learners: <i>&quot;Jua writes notes of this class for everyone in the course. Only the words are kept, not the sound.&quot;</i>
            </li>
            <li>Click Start, choose the Meet tab, and tick &quot;Also share tab audio&quot;. Allow the microphone if asked.</li>
          </ol>
          <button type="button" onClick={() => void start()} disabled={!course} className={btn}>
            Start taking notes
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={8} placeholder="Paste Google Meet's transcript, or write what you taught, the questions asked and what learners should do next." className={field} />
          <button type="button" onClick={() => void sendPaste()} disabled={!course || phase === 'writing'} className={btn}>
            {phase === 'writing' ? 'Writing the notes…' : 'Write the class notes'}
          </button>
        </div>
      )}
    </div>
  );
}

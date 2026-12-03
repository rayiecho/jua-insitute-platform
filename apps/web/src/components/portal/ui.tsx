'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btn, btnGhost, field } from './styles';

async function post(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
  if (!res.ok) throw new Error(data.error ?? 'That did not work. Please try again.');
  return data;
}

/** A form that sends its fields (by name) to an API action, then refreshes the page. */
export function ActionForm({ url, action, extra = {}, submit, done, children, className = 'space-y-4', keep = false, blocked }: { url: string; action: string; extra?: Record<string, unknown>; submit: string; done?: string; children: React.ReactNode; className?: string; keep?: boolean; /** Why it cannot be sent yet; shown beside the button. */ blocked?: string }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          const f = Object.fromEntries(new FormData(e.currentTarget).entries());
          const r = await post(url, { ...f, ...extra, action });
          setMsg({ t: r.message ?? done ?? 'Saved.', ok: true });
          if (!keep) ref.current?.reset();
          router.refresh();
        } catch (err) {
          setMsg({ t: (err as Error).message, ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || Boolean(blocked)} className={btn}>
          {busy ? 'Sending…' : submit}
        </button>
        {blocked && !msg && <span className="text-sm font-semibold text-amber">{blocked}</span>}
        {msg && (
          <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>
            {msg.t}
          </span>
        )}
      </div>
    </form>
  );
}

export function ActionButton({ url, action, extra = {}, label, ask, typeToConfirm, className = btnGhost, go }: { url: string; action: string; extra?: Record<string, unknown>; label: React.ReactNode; ask?: string; typeToConfirm?: string; className?: string; go?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        className={className}
        onClick={async () => {
          if (typeToConfirm) {
            if (prompt(`${ask}\n\nType ${typeToConfirm} to confirm.`) !== typeToConfirm) return;
          } else if (ask && !confirm(ask)) return;
          setBusy(true);
          setErr('');
          try {
            await post(url, { ...extra, action });
            if (go) router.push(go);
            router.refresh();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Working…' : label}
      </button>
      {err && <span className="text-xs font-semibold text-red-700">{err}</span>}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/50">{hint}</span>}
    </label>
  );
}

/** Keeps a page fresh while it is open and visible; what the learner is typing is kept. */
export function LiveRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

export function PrintButton({ label = 'Download / print' }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={btn}>
      {label}
    </button>
  );
}

/** A photo for the profile and ID: cropped square and shrunk in the browser before saving. */
export function PhotoPicker({ current, url = '/api/portal', action = 'photo', extra = {}, note = 'A clear photo of your face. Used on your student ID and CV only.' }: { current: string | null; url?: string; action?: string; extra?: Record<string, unknown>; note?: string }) {
  const [src, setSrc] = useState(current);
  const [err, setErr] = useState('');
  const router = useRouter();
  async function pick(file: File | undefined) {
    if (!file) return;
    setErr('');
    try {
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = 400;
      c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 400, 400);
      const photo = c.toDataURL('image/jpeg', 0.82);
      await post(url, { ...extra, action, photo });
      setSrc(photo);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message || 'That picture could not be opened.');
    }
  }
  return (
    <div className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="Photo" className="h-24 w-24 rounded-2xl object-cover" /> : <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-card text-sm text-ink/45">No photo</span>}
      <div>
        <label className={`${btnGhost} cursor-pointer`}>
          {src ? 'Change photo' : 'Add a photo'}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        <p className="mt-2 text-xs text-ink/50">{note}</p>
        {err && <p className="mt-1 text-xs font-semibold text-red-700">{err}</p>}
      </div>
    </div>
  );
}

/** Choose a day, then a time, then say what you want help with. */
export function SlotPicker({ slots, extra, submit, courses, topicLabel }: { slots: string[]; extra: Record<string, unknown>; submit: string; courses: { id: string; title: string }[]; topicLabel: string }) {
  const tz = { timeZone: 'Africa/Nairobi' } as const;
  const dayOf = (s: string) => new Date(s).toLocaleDateString('en-CA', tz);
  const days = [...new Set(slots.map(dayOf))];
  const [picked, setDay] = useState('');
  const day = days.includes(picked) ? picked : (days[0] ?? '');
  const [time, setTime] = useState('');
  if (!slots.length) return <p className="text-sm text-ink/55">No open times in the next two weeks. Please check again later.</p>;
  return (
    <ActionForm url="/api/portal" action="book" extra={{ ...extra, starts_at: time }} submit={submit} blocked={time && slots.includes(time) ? undefined : 'Now tap a time above.'}>
      <p className="text-sm font-semibold text-ink">1. Choose a day</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => (
          <button key={d} type="button" onClick={() => (setDay(d), setTime(''))} className={`shrink-0 rounded-xl border px-3 py-2 text-center text-sm ${d === day ? 'border-ink bg-ink text-white' : 'border-border bg-white text-ink'}`}>
            <span className="block text-xs opacity-70">{new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
            <b>{new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</b>
          </button>
        ))}
      </div>
      <p className="text-sm font-semibold text-ink">2. Tap a time</p>
      <div className="flex flex-wrap gap-2">
        {slots.filter((s) => dayOf(s) === day).map((s) => (
          <button key={s} type="button" aria-pressed={s === time} onClick={() => setTime(s)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${s === time ? 'border-gold bg-gold text-ink' : 'border-border bg-white text-ink hover:border-gold'}`}>
            {new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...tz })}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink/50">
        Times are Kenya time (EAT). Sessions are 30 minutes. Times less than 30 minutes away are closed.
      </p>
      {time && (
        <p className="rounded-xl bg-gold/15 px-4 py-2.5 text-sm font-semibold text-ink">
          Chosen: {new Date(time).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', ...tz })}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={topicLabel}>
          <input name="topic" required maxLength={160} className={field} placeholder="For example: CSS flexbox" />
        </Field>
        <Field label="Course">
          <select name="course_id" className={field} required>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </ActionForm>
  );
}

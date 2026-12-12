'use client';

import { useRef, useState } from 'react';
import { btn, btnGhost, field } from '@/components/portal/styles';
import { COHORT, QUICK, SITUATIONS, TIERS, quickComplete, suggestTier, tierOf, type Quick, type Tier } from '@/content/programme';

const words = (s: string) => (s.match(/\S+/g) ?? []).length;

async function post(body: object) {
  const res = await fetch('/api/programme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string; url?: string; path?: string; self?: boolean };
  return { ok: res.ok, ...data };
}

const Label = ({ t, hint, children }: { t: string; hint?: string; children: React.ReactNode }) => (
  <label className="block text-sm font-semibold text-ink">
    {t}
    {hint && <span className="mt-0.5 block font-normal text-ink/55">{hint}</span>}
    <span className="mt-1.5 block font-normal">{children}</span>
  </label>
);

/** The Jua Programme application: 4 quick questions → a suggested funding option → the full application. */
export function ProgrammeApply() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [quick, setQuick] = useState<Quick>({});
  const [tier, setTier] = useState<Tier>('full');
  const [plan, setPlan] = useState<'full' | 'two'>('full');
  const [mission, setMission] = useState('');
  const [commitment, setCommitment] = useState('');
  const [voice, setVoice] = useState<{ state: 'none' | 'recording' | 'uploading' | 'saved'; path?: string }>({ state: 'none' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ message: string; self: boolean } | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const go = (s: 1 | 2 | 3) => {
    setStep(s);
    setErr('');
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const suggested = quickComplete(quick) ? suggestTier(quick) : null;
  const noTime = quick.time === 'no';

  const record = async () => {
    if (voice.state === 'recording') return rec.current?.stop();
    setErr('');
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) return setErr('We could not use your microphone. You can write your answer instead.');
    const chunks: Blob[] = [];
    const mr = new MediaRecorder(stream);
    rec.current = mr;
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      setVoice({ state: 'uploading' });
      const u = await post({ action: 'voice_url' });
      const up = u.url ? await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': 'audio/webm' }, body: new Blob(chunks, { type: 'audio/webm' }) }).catch(() => null) : null;
      if (!u.path || !up?.ok) {
        setVoice({ state: 'none' });
        return setErr(u.error ?? 'The voice note could not be uploaded. Check your internet and try again, or write your answer.');
      }
      setVoice({ state: 'saved', path: u.path });
    };
    mr.start();
    setVoice({ state: 'recording' });
    setTimeout(() => mr.state === 'recording' && mr.stop(), 180_000);
  };

  if (done)
    return (
      <div className="rounded-3xl bg-emerald-50 p-6 text-emerald-950 sm:p-8">
        <p className="font-serif text-2xl font-semibold">Thank you. {done.message}</p>
        {done.self ? (
          <>
            <p className="mt-3 text-emerald-950/80">
              Create your Jua account with the same email, then pay {plan === 'two' ? 'US$25 now (and US$25 by week 6)' : 'US$50'} by M-Pesa or MTN MoMo from <b>Access &amp; scholarships</b>. Your admission letter is ready as soon as your payment is confirmed.
            </p>
            <a href="/login?next=/dashboard/access" className={`${btn} mt-5`}>
              Create my account and pay
            </a>
          </>
        ) : (
          <p className="mt-3 text-emerald-950/80">A person at Jua reads every application. We have sent a copy to your email. Orientation runs {COHORT.orientationLabel}, and the programme starts on {COHORT.startsLabel}.</p>
        )}
        <p className="mt-4 text-sm text-emerald-950/60">Please do not apply again: one application per person. To change something, write to info@juainstitute.tech.</p>
      </div>
    );

  return (
    <div ref={top} className="scroll-mt-24">
      <ol className="mb-6 flex flex-wrap gap-2 text-sm font-semibold" aria-label="Steps">
        {['4 quick questions', 'Your funding option', 'Your application'].map((t, i) => (
          <li key={t} className={`rounded-full px-3.5 py-1.5 ${step === i + 1 ? 'bg-ink text-white' : step > i + 1 ? 'bg-gold/25 text-ink' : 'bg-white text-ink/50 ring-1 ring-border'}`}>
            {i + 1}. {t}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="space-y-6">
          {QUICK.map((x, n) => (
            <fieldset key={x.key}>
              <legend className="font-semibold text-ink">
                {n + 1}. {x.q}
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {x.a.map((a) => {
                  const on = quick[x.key] === a.v;
                  return (
                    <label key={a.v} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${on ? 'border-gold bg-gold/10 text-ink' : 'border-border bg-white text-ink/80 hover:border-gold/60'}`}>
                      <input type="radio" name={x.key} value={a.v} checked={on} onChange={() => setQuick({ ...quick, [x.key]: a.v })} className="accent-amber" />
                      {a.l}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {noTime && <p className="rounded-2xl bg-amber/10 p-4 text-sm text-ink">The programme needs at least 5 hours a week and one live class a week for 3 months. If now is not the right time, you are welcome in a later cohort (June–August or October–December 2027).</p>}
          <button
            type="button"
            disabled={!suggested || noTime}
            onClick={() => {
              setTier(suggested!);
              go(2);
            }}
            className={btn}
          >
            See my funding option →
          </button>
        </div>
      )}

      {step === 2 && suggested && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-ink p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">The option that fits you best</p>
            <p className="mt-2 font-serif text-2xl font-semibold">{tierOf(suggested)!.name}</p>
            <p className="mt-1 text-white/75">You pay: {tierOf(suggested)!.pay}</p>
          </div>
          <p className="text-sm text-ink/70">
            <b className="text-ink">This is a suggestion, not your final award.</b> Final awards depend on your full application and the places available. You can ask for a different option below.
          </p>
          <fieldset>
            <legend className="font-semibold text-ink">I am applying for</legend>
            <div className="mt-2 space-y-2">
              {TIERS.map((t) => (
                <label key={t.key} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${tier === t.key ? 'border-gold bg-gold/10' : 'border-border bg-white hover:border-gold/60'}`}>
                  <input type="radio" name="tier" checked={tier === t.key} onChange={() => setTier(t.key)} className="mt-1 accent-amber" />
                  <span>
                    <b className="text-ink">{t.name}</b>
                    {t.key === suggested && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink">Suggested</span>}
                    <span className="block text-ink/65">
                      You pay {t.pay === 'Nothing' ? 'nothing' : t.pay} · {t.places} places
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {tier === 'self' && (
            <fieldset>
              <legend className="font-semibold text-ink">How will you pay?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ['full', 'US$50 in full now'],
                    ['two', 'US$25 now and US$25 by week 6'],
                  ] as const
                ).map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setPlan(v)} className={`rounded-full px-4 py-2 text-sm font-semibold ${plan === v ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(1)} className={btnGhost}>
              ← Back
            </button>
            <button type="button" onClick={() => go(3)} className={btn}>
              Continue to my application →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (voice.state === 'recording' || voice.state === 'uploading') return setErr('Please finish your voice note first.');
            setBusy(true);
            setErr('');
            const f = Object.fromEntries(new FormData(e.currentTarget).entries());
            const r = await post({ ...f, action: 'submit', quick, requested: tier, pay_plan: plan, mission, commitment, voice_path: voice.path, agree: f.agree === 'on' }).catch(() => ({ ok: false, error: 'Check your internet and try again.' }) as Awaited<ReturnType<typeof post>>);
            setBusy(false);
            if (!r.ok) return setErr(r.error ?? 'That did not work. Please try again.');
            setDone({ message: r.message ?? 'Your application is in.', self: Boolean(r.self) });
            top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <p className="rounded-2xl bg-card px-4 py-3 text-sm text-ink/75">
            Applying for: <b className="text-ink">{tierOf(tier)!.name}</b>{' '}
            <button type="button" onClick={() => go(2)} className="font-semibold text-tan underline">
              change
            </button>
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label t="Full name">
              <input name="name" required maxLength={120} autoComplete="name" className={field} />
            </Label>
            <Label t="Age">
              <input name="age" type="number" required min={13} max={60} inputMode="numeric" className={field} />
            </Label>
            <Label t="Email">
              <input name="email" type="email" required maxLength={200} autoComplete="email" className={field} />
            </Label>
            <Label t="Phone or WhatsApp">
              <input name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="+254…" className={field} />
            </Label>
            <Label t="Town or village, and country">
              <input name="location" required maxLength={120} placeholder="For example: Ogwedhi, Kenya" className={field} />
            </Label>
            <Label t="What are you doing now?">
              <select name="situation" required defaultValue="" className={field}>
                <option value="" disabled>
                  Choose one
                </option>
                {SITUATIONS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Label>
          </div>

          <Label t="Your mission" hint="What change do you want to make in your life, family or community, and why does it matter to you? At least 60 words, or record a voice note instead.">
            <textarea value={mission} onChange={(e) => setMission(e.target.value)} rows={7} maxLength={5000} className={field} />
            <span className={`mt-1 block text-xs ${words(mission) >= 60 || voice.state === 'saved' ? 'text-emerald-700' : 'text-ink/50'}`}>{words(mission)} words</span>
          </Label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={record} disabled={voice.state === 'uploading'} className={`rounded-full px-4 py-2 text-sm font-semibold ${voice.state === 'recording' ? 'bg-red-600 text-white' : 'bg-card text-ink ring-1 ring-border'}`}>
              {voice.state === 'recording' ? '■ Stop recording' : voice.state === 'uploading' ? 'Saving…' : voice.state === 'saved' ? '🎤 Record again' : '🎤 Record a voice note instead (up to 3 minutes)'}
            </button>
            {voice.state === 'saved' && <span className="text-sm font-semibold text-emerald-800">Voice note saved ✓</span>}
          </div>

          <Label t="Your commitment" hint="When in your week will you learn, and how will you keep going when it gets hard? At least 25 words.">
            <textarea value={commitment} onChange={(e) => setCommitment(e.target.value)} rows={4} maxLength={3000} className={field} />
            <span className={`mt-1 block text-xs ${words(commitment) >= 25 ? 'text-emerald-700' : 'text-ink/50'}`}>{words(commitment)} words</span>
          </Label>

          <label className="flex items-start gap-3 rounded-2xl border border-border bg-white p-4 text-sm text-ink/80">
            <input type="checkbox" name="agree" required className="mt-1 accent-amber" />
            <span>
              I have read the <a href="#rules" className="font-semibold text-tan underline">important rules</a>. This is my only application, I wrote it in my own words (not with an AI tool), and everything in it is true. I understand that my suggested option is not my final award.
            </span>
          </label>

          {err && (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {err}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(2)} className={btnGhost}>
              ← Back
            </button>
            <button type="submit" disabled={busy} className={btn}>
              {busy ? 'Sending…' : 'Send my application'}
            </button>
          </div>
        </form>
      )}
      {step !== 3 && err && <p className="mt-4 text-sm font-semibold text-red-800">{err}</p>}
    </div>
  );
}

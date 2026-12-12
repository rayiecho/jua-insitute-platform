'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { btn, btnGhost, field } from '@/components/portal/styles';
import { SunRise } from './SunRise';
import {
  AGREEMENTS, ATTEND, COHORT, EDUCATION, ESSAY_MAX, ESSAY_MIN, GROUP_TEXT, REFERRAL_ACK, REFERRAL_RULE, HEARD, HOURS, OCCUPATIONS, PAIRINGS, PLEDGE, SKILLS, VOICE_MAX_S, VOICE_MIN_S,
  ageOn, words, type Screen,
} from '@/content/programme';

type Q = { key: string; q: string; a: { v: string; l: string }[] };
type Course = { slug: string; title: string };
type Sug = { suggestion: string; title: string; text: string };
type Draft = {
  token: string; step: number; name: string; email: string; phone: string; dob: string; country: string; district: string; village: string; occupation: string;
  education: string; computer_skills: string; attend: string; programmes: string[]; group_joined: boolean; funding: string; pay_plan: string; refer_ack?: boolean; suggestion: Sug | null;
};
type R = { ok: boolean; error?: string; message?: string; url?: string; path?: string; outcome?: string; link?: string; group?: string; draft?: Draft; step?: number } & Partial<Sug>;

const KEY = 'jua-apply-draft';
async function post(body: object): Promise<R> {
  try {
    const res = await fetch('/api/programme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as R;
    return { ...data, ok: res.ok };
  } catch {
    return { ok: false, error: 'Check your internet and try again.' };
  }
}
const store = {
  get: () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: (t: string | null) => {
    try {
      if (t) localStorage.setItem(KEY, t);
      else localStorage.removeItem(KEY);
    } catch {
      /* private browsing: progress is still saved on the server */
    }
  },
};

const Label = ({ t, hint, children }: { t: string; hint?: React.ReactNode; children: React.ReactNode }) => (
  <label className="block text-sm font-semibold text-ink">
    {t}
    {hint && <span className="mt-0.5 block font-normal text-ink/60">{hint}</span>}
    <span className="mt-1.5 block font-normal">{children}</span>
  </label>
);
const Part = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <fieldset className="space-y-4 border-t border-border pt-6 first:border-0 first:pt-0">
    <legend className="mb-4 font-serif text-xl font-semibold text-ink">{t}</legend>
    {children}
  </fieldset>
);
function Choice({ name, value, options, onChange }: { name: string; value: string; options: readonly { v: string; l: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <label key={o.v} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${value === o.v ? 'border-gold bg-gold/10 text-ink' : 'border-border bg-white text-ink/80 hover:border-gold/60'}`}>
          <input type="radio" name={name} value={o.v} checked={value === o.v} onChange={() => onChange(o.v)} className="accent-amber" />
          {o.l}
        </label>
      ))}
    </div>
  );
}
const Err = ({ e }: { e: string }) =>
  e ? (
    <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
      {e}
    </p>
  ) : null;

const STEPS = ['Your details', 'Guidance group', 'Funding', 'Quick questions', 'Your application'];

/**
 * The Jua Programme application, in 5 steps: 1 your details (email confirmed with a code),
 * 2 the guidance group, 3 funding, 4 the quick questions (financial aid only), 5 your application.
 * Saved after each step; the applicant comes back by confirming the same email.
 */
export function ProgrammeApply({ questions, courses, places, group }: { questions: Q[]; courses: Course[]; places: { full: number; p80: number; p50: number }; group: string }) {
  const [step, setStep] = useState(1);
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setStep(n);
    setErr('');
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const [email, setEmail] = useState({ a: '', b: '', code: '', sent: '' });
  const [f, setF] = useState({ name: '', phone: '', phone2: '', dob: '', country: 'Kenya', district: '', village: '', occupation: '', occupation_other: '', education: '', computer_skills: '', attend: '' });
  const [programmes, setProgrammes] = useState<string[]>([]);
  const [joined, setJoined] = useState(false);
  const [funding, setFunding] = useState({ funding: '', pay_plan: 'full', refer_ack: false });
  const [s, setS] = useState<Screen>({});
  const [sug, setSug] = useState<Sug | null>(null);
  const [sun, setSun] = useState(false);
  const [g, setG] = useState({ hours: '', weekly_ok: '', heard: '', referral: '', pledge_name: '' });
  const [essay, setEssay] = useState('');
  const [voice, setVoice] = useState<{ state: 'none' | 'recording' | 'uploading' | 'saved'; path?: string; seconds?: number }>({ state: 'none' });
  const [pledge, setPledge] = useState(false);
  const [agree, setAgree] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState<R | null>(null);
  const rec = useRef<MediaRecorder | null>(null);

  const load = (x: Draft) => {
    setD(x);
    const [occ, ...rest] = (x.occupation || '').split(':');
    setF({ name: x.name, phone: x.phone, phone2: x.phone, dob: x.dob, country: x.country || 'Kenya', district: x.district, village: x.village, occupation: occ, occupation_other: rest.join(':'), education: x.education, computer_skills: x.computer_skills, attend: x.attend });
    setProgrammes(x.programmes ?? []);
    setJoined(x.group_joined);
    setFunding({ funding: x.funding, pay_plan: x.pay_plan || 'full', refer_ack: !!x.refer_ack });
    setSug(x.suggestion);
    store.set(x.token);
    setStep(Math.min(5, Math.max(1, x.step)));
  };

  // Back on the same device: pick up where they left off.
  useEffect(() => {
    const token = store.get();
    if (!token) return;
    post({ action: 'resume', draft: token }).then((r) => {
      if (r.ok && r.draft) load(r.draft);
      else store.set(null);
    });
  }, []);

  const save = async (action: string, body: object, next: number) => {
    setBusy(true);
    setErr('');
    const r = await post({ action, draft: d?.token, ...body });
    setBusy(false);
    if (!r.ok) {
      setErr(r.error ?? 'That did not work. Please try again.');
      return;
    }
    if (d) setD({ ...d, step: Math.max(d.step, r.step ?? next) });
    go(r.step ?? next);
  };

  const beginner = f.computer_skills === 'never';
  const title = (slug: string) => courses.find((c) => c.slug === slug)?.title ?? slug;
  const pairs = useMemo(() => PAIRINGS.filter((p) => p.every((x) => courses.some((c) => c.slug === x))), [courses]);
  const age = f.dob ? ageOn(f.dob) : null;
  const essayWords = words(essay);
  const aid = funding.funding === 'aid';
  const reached = d?.step ?? 1;
  const visible = STEPS.map((t, i) => ({ t, n: i + 1 })).filter((x) => x.n !== 4 || funding.funding !== 'self');

  const toggle = (slug: string) => {
    if (programmes.includes(slug)) setProgrammes(programmes.filter((p) => p !== slug));
    else if (programmes.length < 2) setProgrammes([...programmes, slug]);
  };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const record = async () => {
    if (voice.state === 'recording') return rec.current?.stop();
    setErr('');
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) return setErr('We could not use your microphone. You can write your essay instead.');
    const chunks: Blob[] = [];
    const mr = new MediaRecorder(stream);
    rec.current = mr;
    const started = performance.now();
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const seconds = Math.round((performance.now() - started) / 1000);
      if (seconds < VOICE_MIN_S) {
        setVoice({ state: 'none' });
        return setErr(`Your voice note was ${seconds} seconds. It needs to be between 1 and 3 minutes: please record again.`);
      }
      setVoice({ state: 'uploading' });
      const u = await post({ action: 'voice_url', draft: d?.token });
      const up = u.url ? await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': 'audio/webm' }, body: new Blob(chunks, { type: 'audio/webm' }) }).catch(() => null) : null;
      if (!u.path || !up?.ok) {
        setVoice({ state: 'none' });
        return setErr(u.error ?? 'The voice note could not be uploaded. Check your internet and try again, or write your essay.');
      }
      setVoice({ state: 'saved', path: u.path, seconds: Math.min(seconds, VOICE_MAX_S) });
    };
    mr.start();
    setVoice({ state: 'recording' });
    setTimeout(() => mr.state === 'recording' && mr.stop(), VOICE_MAX_S * 1000);
  };

  if (done)
    return (
      <div ref={top} className={`rounded-3xl p-6 sm:p-8 ${done.outcome === 'not_admitted' ? 'bg-card text-ink' : 'bg-emerald-50 text-emerald-950'}`}>
        <p className="font-serif text-2xl font-semibold">{done.outcome === 'not_admitted' ? 'Thank you for applying.' : 'Thank you. Your application is in.'}</p>
        <p className="mt-3 text-lg">{done.message}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {done.link && (
            <a href={done.link} className={btn}>
              {done.outcome === 'self' ? 'Pay now' : 'Complete my admission'}
            </a>
          )}
          {done.group && done.outcome !== 'not_admitted' && (
            <a href={done.group} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white">
              {COHORT.name} guidance group on WhatsApp
            </a>
          )}
        </div>
        <p className="mt-5 text-sm opacity-70">We have sent a copy to your email. Please don&apos;t submit another application: one application per person.</p>
      </div>
    );

  return (
    <div ref={top} className="scroll-mt-24">
      <ol className="mb-6 flex flex-wrap gap-2 text-sm font-semibold" aria-label="Steps">
        {visible.map(({ t, n }, i) => {
          const can = !!d && n <= reached && n !== step;
          return (
            <li key={t}>
              <button type="button" disabled={!can} onClick={() => go(n)} className={`rounded-full px-3.5 py-1.5 ${step === n ? 'bg-ink text-white' : d && n <= reached ? 'bg-gold/25 text-ink hover:bg-gold/40' : 'bg-white text-ink/50 ring-1 ring-border'}`}>
                {i + 1}. {t}
                {n === 4 ? ' (aid only)' : ''}
              </button>
            </li>
          );
        })}
      </ol>

      {/* ------------------------------------------------ 1. Your details: first, the email */}
      {step === 1 && !d && (
        <div className="space-y-4">
          <p className="text-ink/75">We send every decision and your admission letter by email, so first we confirm your email address with a 6-digit code. Already started? Use the same email to continue where you left off.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label t="Email address">
              <input value={email.a} onChange={(e) => setEmail({ ...email, a: e.target.value })} type="email" autoComplete="email" disabled={!!email.sent} className={field} />
            </Label>
            <Label t="Type your email again">
              <input value={email.b} onChange={(e) => setEmail({ ...email, b: e.target.value })} type="email" autoComplete="off" disabled={!!email.sent} onPaste={(e) => e.preventDefault()} className={field} />
            </Label>
          </div>
          {!email.sent ? (
            <button
              type="button"
              disabled={busy || !email.a}
              className={btn}
              onClick={async () => {
                if (email.a.trim().toLowerCase() !== email.b.trim().toLowerCase()) return setErr('The two email addresses are not the same.');
                setBusy(true);
                setErr('');
                const r = await post({ action: 'send_code', email: email.a.trim() });
                setBusy(false);
                if (!r.ok) return setErr(r.error ?? 'We could not send the code.');
                setEmail({ ...email, sent: r.message ?? 'Code sent.' });
              }}
            >
              {busy ? 'Sending…' : 'Send me a code'}
            </button>
          ) : (
            <div className="space-y-3 rounded-2xl bg-card p-4">
              <p className="text-sm text-ink/75">{email.sent} Check your spam folder if you can&apos;t see it.</p>
              <div className="flex flex-wrap items-center gap-3">
                <input value={email.code} onChange={(e) => setEmail({ ...email, code: e.target.value.replace(/\D/g, '').slice(0, 6) })} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" aria-label="6-digit code" className={`${field} w-44 text-center font-mono text-lg tracking-[0.3em]`} />
                <button
                  type="button"
                  disabled={busy || email.code.length !== 6}
                  className={btn}
                  onClick={async () => {
                    setBusy(true);
                    setErr('');
                    const r = await post({ action: 'verify_code', email: email.a.trim(), code: email.code });
                    setBusy(false);
                    if (!r.ok || !r.draft) return setErr(r.error ?? 'That code did not work.');
                    load(r.draft);
                  }}
                >
                  Confirm my email
                </button>
                <button type="button" onClick={() => setEmail({ ...email, sent: '', code: '' })} className="text-sm font-semibold text-tan underline">
                  Change email or send again
                </button>
              </div>
            </div>
          )}
          <Err e={err} />
        </div>
      )}

      {/* ------------------------------------------------ 1. Your details */}
      {step === 1 && d && (
        <form
          className="space-y-8"
          onSubmit={async (e) => {
            e.preventDefault();
            await save('details', { ...f, programmes }, 2);
          }}
        >
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Email confirmed: <b>{d.email}</b>. Your progress is saved after each step.
          </p>
          <Part t="About you">
            <Label t="Full name (as on your ID)">
              <input value={f.name} onChange={set('name')} required maxLength={120} autoComplete="name" className={field} />
            </Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Label t="WhatsApp number (with country code)">
                <input value={f.phone} onChange={set('phone')} type="tel" required maxLength={40} autoComplete="tel" placeholder="+254 712 345 678" className={field} />
              </Label>
              <Label t="Type your WhatsApp number again">
                <input value={f.phone2} onChange={set('phone2')} type="tel" required maxLength={40} autoComplete="off" onPaste={(e) => e.preventDefault()} className={field} />
              </Label>
              <Label t="Date of birth" hint={age != null && age > 0 ? `Your age on ${COHORT.startsLabel}: ${age}` : undefined}>
                <input value={f.dob} onChange={set('dob')} type="date" required max="2015-12-31" min="1950-01-01" className={field} />
              </Label>
              <Label t="Country">
                <input value={f.country} onChange={set('country')} required maxLength={60} autoComplete="country-name" className={field} />
              </Label>
              <Label t="County or district">
                <input value={f.district} onChange={set('district')} required maxLength={80} placeholder="For example: Kisumu" className={field} />
              </Label>
              <Label t="Village or town">
                <input value={f.village} onChange={set('village')} required maxLength={80} placeholder="For example: Ogwedhi" className={field} />
              </Label>
            </div>
            {age != null && age > 0 && (age < 16 || age > 30) && <p className="rounded-2xl bg-amber/10 p-3 text-sm text-ink">The Jua Programme is for young people aged 16 to 30 on {COHORT.startsLabel}.</p>}
            {age != null && age >= 16 && age < 18 && <p className="rounded-2xl bg-card p-3 text-sm text-ink/80">You are under 18: you will be admitted on condition, with your guardian&apos;s consent.</p>}
            <div>
              <p className="text-sm font-semibold text-ink">Occupation</p>
              <div className="mt-1.5">
                <Choice name="occupation" value={f.occupation} options={OCCUPATIONS} onChange={(v) => setF({ ...f, occupation: v })} />
              </div>
              {f.occupation === 'other' && <input value={f.occupation_other} onChange={set('occupation_other')} required maxLength={60} placeholder="Please specify" aria-label="Your occupation" className={`${field} mt-2`} />}
            </div>
          </Part>

          <Part t="Background">
            <Label t="Highest education level">
              <select value={f.education} onChange={set('education')} required className={field}>
                <option value="" disabled>
                  Choose one
                </option>
                {EDUCATION.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Label>
            <div>
              <p className="text-sm font-semibold text-ink">Current computer skills</p>
              <div className="mt-1.5">
                <Choice
                  name="computer_skills"
                  value={f.computer_skills}
                  options={SKILLS}
                  onChange={(v) => setF({ ...f, computer_skills: v })}
                />
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">How will you attend?</p>
              <div className="mt-1.5">
                <Choice name="attend" value={f.attend} options={ATTEND} onChange={(v) => setF({ ...f, attend: v })} />
              </div>
            </div>
          </Part>

          <Part t="Your programmes (up to 2)">
            {beginner && <p className="rounded-2xl bg-gold/10 p-4 text-sm text-ink">Never used a computer? Start with IT Fundamentals, or pair it with English Level 1.</p>}
            {pairs.length > 0 && (
                <div className="text-sm">
                  <p className="text-ink/65">Suggested pairings:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pairs.map((p) => (
                      <button key={p.join()} type="button" onClick={() => setProgrammes([...p])} className={`rounded-full px-3.5 py-1.5 font-semibold ${programmes.join() === p.join() ? 'bg-ink text-white' : 'bg-card text-ink ring-1 ring-border hover:ring-gold'}`}>
                        {title(p[0])} + {title(p[1])}
                      </button>
                    ))}
                  </div>
                </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {courses.map((c) => {
                const on = programmes.includes(c.slug);
                const off = !on && programmes.length >= 2;
                return (
                  <label key={c.slug} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${on ? 'border-gold bg-gold/10 text-ink' : off ? 'border-border bg-card text-ink/35' : 'cursor-pointer border-border bg-white text-ink/85 hover:border-gold/60'}`}>
                    <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(c.slug)} className="accent-amber" />
                    {c.title}
                  </label>
                );
              })}
            </div>
          </Part>
          <Err e={err} />
          <button type="submit" disabled={busy} className={btn}>
            {busy ? 'Saving…' : 'Save and continue →'}
          </button>
        </form>
      )}

      {/* ------------------------------------------------ 2. Guidance group */}
      {step === 2 && d && (
        <div className="space-y-5">
          <p className="text-lg text-ink">{GROUP_TEXT}</p>
          {group ? (
            <>
              <a href={group} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white hover:opacity-90">
                Join the {COHORT.name} guidance group on WhatsApp
              </a>
              <label className="flex items-start gap-3 rounded-2xl border border-border bg-white p-4 text-ink">
                <input type="checkbox" checked={joined} onChange={(e) => setJoined(e.target.checked)} className="mt-1 accent-amber" />
                <span>I have joined the {COHORT.name} guidance group.</span>
              </label>
            </>
          ) : (
            <p className="rounded-2xl bg-card p-4 text-sm text-ink/70">The group link will appear here shortly. You can continue your application now.</p>
          )}
          <Err e={err} />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(1)} className={btnGhost}>
              ← Back
            </button>
            <button type="button" disabled={busy || (!!group && !joined)} onClick={() => save('group', { joined }, 3)} className={btn}>
              Save and continue →
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------ 3. Funding */}
      {step === 3 && d && (
        <div className="space-y-5">
          <p className="font-serif text-2xl font-semibold text-ink">How will you fund your programme?</p>
          <Choice
            name="funding"
            value={funding.funding}
            options={[
              { v: 'self', l: "I'll self-sponsor (US$50, at once or in 2 instalments)" },
              { v: 'aid', l: "I'm applying for financial aid (a Jua Foundation Scholarship)" },
            ]}
            onChange={(v) => setFunding({ ...funding, funding: v })}
          />
          {funding.funding === 'aid' && (
            <div className="space-y-3 rounded-2xl border-2 border-amber/40 bg-white p-4">
              <p className="font-semibold text-ink">{REFERRAL_RULE}</p>
              <label className="flex items-start gap-3 text-ink/85">
                <input type="checkbox" checked={funding.refer_ack} onChange={(e) => setFunding({ ...funding, refer_ack: e.target.checked })} className="mt-1 accent-amber" />
                <span>{REFERRAL_ACK}</span>
              </label>
            </div>
          )}
          {funding.funding === 'self' && (
            <div>
              <p className="text-sm font-semibold text-ink">How will you pay the US$50?</p>
              <div className="mt-1.5">
                <Choice
                  name="pay_plan"
                  value={funding.pay_plan}
                  options={[
                    { v: 'full', l: 'At once' },
                    { v: 'two', l: 'In 2 instalments: US$25 at admission and US$25 by week 6' },
                  ]}
                  onChange={(v) => setFunding({ ...funding, pay_plan: v })}
                />
              </div>
            </div>
          )}
          <Err e={err} />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(2)} className={btnGhost}>
              ← Back
            </button>
            <button type="button" disabled={busy || !funding.funding || (funding.funding === 'aid' && !funding.refer_ack)} onClick={() => save('funding', funding, funding.funding === 'self' ? 5 : 4)} className={btn}>
              Save and continue →
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------ 4. Quick questions (financial aid only) */}
      {step === 4 && d && aid && sun && <SunRise />}
      {step === 4 && d && aid && !sun && !sug && (
        <div className="space-y-6">
          {questions.map((q, n) => (
            <fieldset key={q.key}>
              <legend className="font-semibold text-ink">
                {n + 1}. {q.q}
              </legend>
              <div className="mt-2">
                <Choice name={q.key} value={(s[q.key as keyof Screen] as string) ?? ''} options={q.a} onChange={(v) => setS({ ...s, [q.key]: v })} />
              </div>
            </fieldset>
          ))}
          <Err e={err} />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(3)} className={btnGhost}>
              ← Back
            </button>
            <button
              type="button"
              disabled={busy || !questions.every((q) => s[q.key as keyof Screen])}
              className={btn}
              onClick={async () => {
                setBusy(true);
                setErr('');
                setSun(true);
                const [r] = await Promise.all([post({ action: 'suggest', draft: d.token, screen: s }), new Promise((ok) => setTimeout(ok, 2400))]);
                setBusy(false);
                setSun(false);
                if (!r.ok) return setErr(r.error ?? 'Please try again.');
                setSug({ suggestion: r.suggestion ?? '', title: r.title ?? '', text: r.text ?? '' });
                setD({ ...d, step: Math.max(d.step, 5) });
              }}
            >
              See my suggested option →
            </button>
          </div>
        </div>
      )}
      {step === 4 && d && aid && !sun && sug && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-ink p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Your suggested option</p>
            <p className="mt-2 font-serif text-2xl font-semibold">{sug.title}</p>
            <p className="mt-1 text-white/80">{sug.text}</p>
          </div>
          <div className="space-y-3 rounded-3xl border-2 border-amber/40 bg-white p-5 text-ink/85">
            <p>
              <b className="text-ink">This is a suggested option, not your final award.</b> Final awards are decided after we review your full application, and may change. Places are limited: {places.full} Full, {places.p80} at 80% and {places.p50} at 50% per cohort.
            </p>
            <p>
              ⚠️ <b className="text-ink">One application per person.</b> Repeated applications or false information lead to <b className="text-ink">automatic disqualification</b>.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setSug(null)} className={btnGhost}>
              ← Change my answers
            </button>
            <button type="button" onClick={() => go(5)} className={btn}>
              Continue to my application →
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------ 5. Your application */}
      {step === 5 && d && (
        <form
          className="space-y-8"
          onSubmit={async (e) => {
            e.preventDefault();
            if (voice.state === 'recording' || voice.state === 'uploading') return setErr('Please finish your voice note first.');
            setBusy(true);
            setErr('');
            const website = (e.currentTarget.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
            const r = await post({ action: 'submit', draft: d.token, ...g, website, essay, voice_path: voice.path, voice_seconds: voice.seconds, pledge, agreements: agree });
            setBusy(false);
            if (!r.ok) return setErr(r.error ?? 'That did not work. Please try again.');
            store.set(null);
            setDone(r);
            top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <p className="rounded-2xl bg-card px-4 py-3 text-sm text-ink/75">
            {funding.funding === 'self' ? (
              <>
                Funding: <b className="text-ink">Self-sponsored</b> ({funding.pay_plan === 'two' ? '2 instalments' : 'at once'})
              </>
            ) : (
              <>
                Your suggested option: <b className="text-ink">{sug?.title ?? 'financial aid'}</b>
              </>
            )}
          </p>

          <Part t="Your commitment">
            <div>
              <p className="text-sm font-semibold text-ink">How many hours a week can you give?</p>
              <div className="mt-1.5">
                <Choice name="hours" value={g.hours} options={HOURS} onChange={(v) => setG({ ...g, hours: v })} />
              </div>
              {g.hours === 'under5' && <p className="mt-2 rounded-2xl bg-amber/10 p-3 text-sm text-ink">The programme needs at least 5 hours a week. You will be admitted on condition, and asked to confirm you can make 5 hours.</p>}
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">I can attend one live class every week and complete my weekly work.</p>
              <div className="mt-1.5">
                <Choice
                  name="weekly_ok"
                  value={g.weekly_ok}
                  options={[
                    { v: 'yes', l: 'Yes' },
                    { v: 'no', l: 'No' },
                  ]}
                  onChange={(v) => setG({ ...g, weekly_ok: v })}
                />
              </div>
            </div>
          </Part>

          <Part t="Your essay">
            <p className="text-ink/80">
              In <b>{`${ESSAY_MIN}–${ESSAY_MAX} words`}</b>, tell us: (1) the change you want to make in your life, family or community, and why it matters to you; (2) how Jua will help you get there; (3) your commitment: how you&apos;ll make time for the 3 months, and what you&apos;ll do when it gets hard.
            </p>
            <p className="text-sm text-ink/65">
              You may write in <b>English or Kiswahili</b>, or record a <b>2–3 minute voice note</b> instead.
            </p>
            <textarea value={essay} onChange={(e) => setEssay(e.target.value)} rows={10} maxLength={6000} aria-label="Your essay" className={field} />
            <p className={`text-sm font-semibold ${essayWords >= ESSAY_MIN && essayWords <= ESSAY_MAX ? 'text-emerald-700' : essayWords > ESSAY_MAX ? 'text-amber' : 'text-ink/50'}`}>
              {essayWords} words{essayWords < ESSAY_MIN && voice.state !== 'saved' ? ` · at least ${ESSAY_MIN}` : essayWords > ESSAY_MAX ? ` · please keep it to about ${ESSAY_MAX}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={record} disabled={voice.state === 'uploading'} className={`rounded-full px-4 py-2 text-sm font-semibold ${voice.state === 'recording' ? 'bg-red-600 text-white' : 'bg-card text-ink ring-1 ring-border'}`}>
                {voice.state === 'recording' ? '■ Stop recording' : voice.state === 'uploading' ? 'Saving…' : voice.state === 'saved' ? '🎤 Record again' : '🎤 Record a voice note instead'}
              </button>
              {voice.state === 'recording' && <span className="text-sm text-ink/65">Speak for 1 to 3 minutes. It stops by itself at 3 minutes.</span>}
              {voice.state === 'saved' && (
                <span className="text-sm font-semibold text-emerald-800">
                  Voice note saved ✓ ({Math.floor((voice.seconds ?? 0) / 60)}:{String((voice.seconds ?? 0) % 60).padStart(2, '0')})
                </span>
              )}
            </div>
          </Part>

          <Part t="Pledge">
            <label className="flex items-start gap-3 rounded-2xl border border-border bg-white p-4 text-ink/85">
              <input type="checkbox" checked={pledge} onChange={(e) => setPledge(e.target.checked)} className="mt-1 accent-amber" />
              <span>{PLEDGE}</span>
            </label>
            <Label t="Type your full name as your signature">
              <input value={g.pledge_name} onChange={(e) => setG({ ...g, pledge_name: e.target.value })} required maxLength={120} className={`${field} font-serif text-lg italic`} />
            </Label>
          </Part>

          <Part t="Agreements">
            <div className="space-y-2">
              {AGREEMENTS.map((a) => (
                <label key={a.key} className="flex items-start gap-3 text-sm text-ink/85">
                  <input type="checkbox" checked={!!agree[a.key]} onChange={(e) => setAgree({ ...agree, [a.key]: e.target.checked })} className="mt-1 accent-amber" />
                  <span>
                    {a.l}
                    {'href' in a && a.href && (
                      <>
                        {' '}
                        <a href={a.href} target="_blank" className="font-semibold text-tan underline">
                          Read it
                        </a>
                      </>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </Part>

          <Part t="One last thing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Label t="How did you hear about Jua?">
                <select value={g.heard} onChange={(e) => setG({ ...g, heard: e.target.value })} className={field}>
                  <option value="">Choose one</option>
                  {HEARD.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Label>
              <Label t="Referral code (optional)">
                <input value={g.referral} onChange={(e) => setG({ ...g, referral: e.target.value })} maxLength={40} className={`${field} uppercase`} />
              </Label>
            </div>
          </Part>

          <Err e={err} />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => go(funding.funding === 'self' ? 3 : 4)} className={btnGhost}>
              ← Back
            </button>
            <button type="submit" disabled={busy} className={btn}>
              {busy ? 'Sending…' : 'Send my application'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

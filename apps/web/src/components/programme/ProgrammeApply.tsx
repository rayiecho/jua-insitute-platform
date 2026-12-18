'use client';

import { useEffect, useRef, useState } from 'react';
import { btn, field } from '@/components/portal/styles';
import { QrLinks } from '@/components/site/QrCode';
import {
  AGREEMENTS, ATTEND, COHORT, EDUCATION, REFERRAL_ACK, REFERRAL_RULE, HEARD, HOURS, OCCUPATIONS, PLEDGE, SKILLS, VOICE_MAX_S, VOICE_MIN_S,
  ageOn, type JuaLink,
} from '@/content/programme';

type R = { ok: boolean; error?: string; message?: string; url?: string; path?: string; outcome?: string; link?: string };

/** Answers are kept on this device while the person types, so a dropped connection or a refresh loses nothing. */
const KEY = 'jua-apply-form-v2';
const REF_KEY = 'jua-ref';
async function post(body: object): Promise<R> {
  try {
    const res = await fetch('/api/programme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as R;
    return { ...data, ok: res.ok };
  } catch {
    return { ok: false, error: 'Check your internet and try again. Your answers are still here.' };
  }
}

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
function Choice({ name, value, options, onChange, cols = 2 }: { name: string; value: string; options: readonly { v: string; l: string }[]; onChange: (v: string) => void; cols?: 1 | 2 }) {
  return (
    <div className={`grid gap-2 ${cols === 2 ? 'sm:grid-cols-2' : ''}`}>
      {options.map((o) => (
        <label key={o.v} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${value === o.v ? 'border-gold bg-gold/10 text-ink' : 'border-border bg-white text-ink/80 hover:border-gold/60'}`}>
          <input type="radio" name={name} value={o.v} checked={value === o.v} onChange={() => onChange(o.v)} className="accent-amber" />
          {o.l}
        </label>
      ))}
    </div>
  );
}

const MONEY = [
  { v: 'aid', l: "I'm applying for a scholarship (Jua Foundation Scholarship)" },
  { v: 'self-full', l: "I'll pay myself: US$50 at once" },
  { v: 'self-two', l: "I'll pay myself: 2 instalments of US$25" },
] as const;

const EMPTY = {
  email: '', email2: '', name: '', phone: '', phone2: '', dob: '', country: 'Kenya', district: '', village: '', occupation: '', occupation_other: '',
  education: '', computer_skills: '', attend: '', money: '', refer_ack: false, hours: '', weekly_ok: '', essay: '', pledge: false, pledge_name: '', heard: '', referral: '',
  agree: {} as Record<string, boolean>,
  interests: [] as string[],
};

/**
 * The Jua Programme application, on one page with one button: your details, how you'll fund it
 * (a scholarship, or paying yourself), and your application (essay or voice note, pledge, agreements).
 * Once it is sent, the applicant is invited to join the guidance group and follow Jua's channels.
 */
export type ProgrammeChoice = { slug: string; title: string; tagline: string | null };

export function ProgrammeApply({ links, programmes = [] }: { links: JuaLink[]; programmes?: ProgrammeChoice[] }) {
  const [f, setF] = useState(EMPTY);
  const [voice, setVoice] = useState<{ state: 'none' | 'recording' | 'uploading' | 'saved'; path?: string; seconds?: number }>({ state: 'none' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<R | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  // Pick up the answers typed earlier on this device.
  useEffect(() => {
    // A team lead's link (/apply?ref=CODE): remember the code for 60 days, so someone who comes back later is still counted for them.
    const fromLink = new URLSearchParams(window.location.search).get('ref')?.trim().toUpperCase().slice(0, 40) ?? '';
    let ref = /^[A-Z0-9-]{3,40}$/.test(fromLink) ? fromLink : '';
    try {
      if (ref) localStorage.setItem(REF_KEY, JSON.stringify({ code: ref, at: Date.now() }));
      const kept = JSON.parse(localStorage.getItem(REF_KEY) ?? 'null') as { code?: string; at?: number } | null;
      if (!ref && kept?.code && Date.now() - (kept.at ?? 0) < 60 * 86_400_000) ref = kept.code;
    } catch {
      /* private browsing: the code from the link is still used below */
    }
    let restored: typeof EMPTY | null = null;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) restored = { ...EMPTY, ...(JSON.parse(saved) as Partial<typeof EMPTY>) };
    } catch {
      /* nothing saved, or private browsing */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved answers once, after the page has loaded
    if (restored || ref) setF({ ...(restored ?? EMPTY), referral: restored?.referral || ref });
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current || done) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(f));
    } catch {
      /* storage full or blocked: the form still works */
    }
  }, [f, done]);

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const age = f.dob ? ageOn(f.dob) : null;
  const aid = f.money === 'aid';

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
      const u = await post({ action: 'voice_url' });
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

  const fail = (message: string) => {
    setErr(message);
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (done) {
    const follow = links.filter((l) => l.key !== 'apply');
    return (
      <div ref={top} className="space-y-6">
        <div className={`rounded-3xl p-6 sm:p-8 ${done.outcome === 'not_admitted' ? 'bg-card text-ink' : 'bg-emerald-50 text-emerald-950'}`}>
          <p className="font-serif text-2xl font-semibold">{done.outcome === 'not_admitted' ? 'Thank you for applying.' : 'Thank you. Your application is in.'}</p>
          <p className="mt-3 text-lg">{done.message}</p>
          {done.link && (
            <a href={done.link} className={`${btn} mt-5`}>
              {done.outcome === 'self' ? 'Pay now' : 'Complete my admission'}
            </a>
          )}
          <p className="mt-5 text-sm opacity-70">We have sent a copy to your email. Please don&apos;t send another application: one application per person.</p>
        </div>
        {done.outcome !== 'not_admitted' && follow.length > 0 && (
          <div className="space-y-4">
            <div>
              <p className="font-serif text-xl font-semibold text-ink">Next, stay connected</p>
              <p className="text-ink/70">We recommend you join the {COHORT.name} Application Group for updates, tips and answers while we review applications, and follow Jua&apos;s channels. Tap a button, or scan a code with another phone.</p>
            </div>
            <QrLinks links={follow} compact />
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={top}>
      <form
        className="space-y-8"
        onSubmit={async (e) => {
          e.preventDefault();
          if (voice.state === 'recording' || voice.state === 'uploading') return fail('Please finish your voice note first.');
          if (f.email.trim().toLowerCase() !== f.email2.trim().toLowerCase()) return fail('The two email addresses are not the same. Type the same email in both boxes.');
          if (!f.money) return fail('Please choose whether you are applying for a scholarship or paying yourself.');
          if (!f.essay.trim() && voice.state !== 'saved') return fail('Please write your essay, or record a voice note instead.');
          setBusy(true);
          setErr('');
          const website = (e.currentTarget.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
          const r = await post({
            action: 'apply',
            website,
            email: f.email.trim(),
            email2: f.email2.trim(),
            name: f.name, phone: f.phone, phone2: f.phone2, dob: f.dob, country: f.country, district: f.district, village: f.village,
            occupation: f.occupation, occupation_other: f.occupation_other, education: f.education, computer_skills: f.computer_skills, attend: f.attend,
            funding: aid ? 'aid' : 'self',
            pay_plan: f.money === 'self-two' ? 'two' : 'full',
            refer_ack: f.refer_ack,
            hours: f.hours, weekly_ok: f.weekly_ok, essay: f.essay, voice_path: voice.path, voice_seconds: voice.seconds,
            pledge: f.pledge, pledge_name: f.pledge_name, agreements: f.agree, heard: f.heard, referral: f.referral,
            interests: (f.interests ?? []).filter((x) => programmes.some((c) => c.slug === x)),
          });
          setBusy(false);
          if (!r.ok) return fail(r.error ?? 'That did not work. Please try again.');
          try {
            localStorage.removeItem(KEY);
          } catch {
            /* nothing to clear */
          }
          setDone(r);
          top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      >
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <p className="text-ink/75">
          Fill in this one form and press <b>Send my application</b> at the end. Your answers are kept on this phone while you type. We send every decision and your admission letter by email, so type your email carefully, twice.
        </p>

        <Part t="About you">
          <div className="grid gap-4 sm:grid-cols-2">
            <Label t="Email address">
              <input value={f.email} onChange={set('email')} type="email" required maxLength={200} autoComplete="email" className={field} />
            </Label>
            <Label t="Type your email again">
              <input value={f.email2} onChange={set('email2')} type="email" required maxLength={200} autoComplete="off" onPaste={(e) => e.preventDefault()} className={field} />
            </Label>
          </div>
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
              <Choice name="computer_skills" value={f.computer_skills} options={SKILLS} onChange={(v) => setF({ ...f, computer_skills: v })} />
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">How will you attend?</p>
            <div className="mt-1.5">
              <Choice name="attend" value={f.attend} options={ATTEND} onChange={(v) => setF({ ...f, attend: v })} />
            </div>
          </div>
        </Part>

        {programmes.length > 0 && (
          <Part t="Programmes you would like to study">
            <p className="text-sm text-ink/70">Tick every programme that interests you: as many as you like, or none yet. It helps us plan classes and tutors, and it does not change your chances.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {programmes.map((c) => {
                const on = (f.interests ?? []).includes(c.slug);
                return (
                  <label key={c.slug} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${on ? 'border-gold bg-gold/10' : 'border-border bg-white hover:border-gold/60'}`}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) => setF({ ...f, interests: e.target.checked ? [...(f.interests ?? []), c.slug] : (f.interests ?? []).filter((x) => x !== c.slug) })}
                      className="mt-1 accent-amber"
                    />
                    <span>
                      <span className="block font-semibold text-ink">{c.title}</span>
                      {c.tagline && <span className="block text-sm text-ink/65">{c.tagline}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </Part>
        )}

        <Part t="Scholarship or paying yourself">
          <Choice name="money" value={f.money} options={MONEY} onChange={(v) => setF({ ...f, money: v })} cols={1} />
          {aid && (
            <div className="space-y-3 rounded-2xl border-2 border-amber/40 bg-white p-4">
              <p className="font-semibold text-ink">{REFERRAL_RULE}</p>
              <label className="flex items-start gap-3 text-ink/85">
                <input type="checkbox" checked={f.refer_ack} onChange={(e) => setF({ ...f, refer_ack: e.target.checked })} required className="mt-1 accent-amber" />
                <span>{REFERRAL_ACK}</span>
              </label>
            </div>
          )}
        </Part>

        <Part t="Your commitment">
          <div>
            <p className="text-sm font-semibold text-ink">How many hours a week can you give?</p>
            <div className="mt-1.5">
              <Choice name="hours" value={f.hours} options={HOURS} onChange={(v) => setF({ ...f, hours: v })} />
            </div>
            {f.hours === 'under5' && <p className="mt-2 rounded-2xl bg-amber/10 p-3 text-sm text-ink">The programme needs at least 5 hours a week. You will be admitted on condition, and asked to confirm you can make 5 hours.</p>}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">I can attend one live class every week and complete my weekly work.</p>
            <div className="mt-1.5">
              <Choice
                name="weekly_ok"
                value={f.weekly_ok}
                options={[
                  { v: 'yes', l: 'Yes' },
                  { v: 'no', l: 'No' },
                ]}
                onChange={(v) => setF({ ...f, weekly_ok: v })}
              />
            </div>
          </div>
        </Part>

        <Part t="Your essay">
          <p className="text-ink/80">
            Tell us: (1) the change you want to make in your life, family or community, and why it matters to you; (2) how Jua will help you get there; (3) your commitment: how you&apos;ll make time for the 3 months, and what you&apos;ll do when it gets hard.
          </p>
          <p className="text-sm text-ink/65">
            Write as much as you need, in <b>English or Kiswahili</b>, or record a <b>voice note of 1 to 3 minutes</b> instead.
          </p>
          <textarea value={f.essay} onChange={set('essay')} rows={10} maxLength={6000} aria-label="Your essay" className={field} />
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
            <input type="checkbox" checked={f.pledge} onChange={(e) => setF({ ...f, pledge: e.target.checked })} required className="mt-1 accent-amber" />
            <span>{PLEDGE}</span>
          </label>
          <Label t="Type your full name as your signature">
            <input value={f.pledge_name} onChange={set('pledge_name')} required maxLength={120} className={`${field} font-serif text-lg italic`} />
          </Label>
        </Part>

        <Part t="Agreements">
          <div className="space-y-2">
            {AGREEMENTS.map((a) => (
              <label key={a.key} className="flex items-start gap-3 text-sm text-ink/85">
                <input type="checkbox" checked={!!f.agree[a.key]} onChange={(e) => setF({ ...f, agree: { ...f.agree, [a.key]: e.target.checked } })} required className="mt-1 accent-amber" />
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
              <select value={f.heard} onChange={set('heard')} className={field}>
                <option value="">Choose one</option>
                {HEARD.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Label>
            <Label t="Referral code (optional)">
              <input value={f.referral} onChange={set('referral')} maxLength={40} className={`${field} uppercase`} />
            </Label>
          </div>
        </Part>

        <div ref={bottom} className="space-y-3">
          {err && (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {err}
            </p>
          )}
          <button type="submit" disabled={busy} className={`${btn} w-full sm:w-auto`}>
            {busy ? 'Sending…' : 'Send my application'}
          </button>
        </div>
      </form>
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { T } from '@/content/access-text';

type Res = { ok: boolean; url?: string; message?: string; error?: string; id?: string; path?: string };
export const post = async (body: Record<string, unknown>): Promise<Res> => {
  const res = await fetch('/api/access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = res ? await res.json().catch(() => ({})) : { error: 'No internet connection. Try again.' };
  return { ok: !!res?.ok, ...(d as Omit<Res, 'ok'>) };
};

const btn = 'rounded-full px-5 py-3 text-base font-semibold disabled:opacity-50';

export function AcceptAward({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await post({ action: 'accept', course_id: courseId });
          setMsg(r.message ?? r.error ?? '');
          setBusy(false);
          if (r.ok) router.refresh();
        }}
        className={`${btn} bg-ink text-white`}
      >
        {busy ? 'Accepting…' : T.acceptButton}
      </button>
      {msg && <p className="w-full text-sm text-ink/75">{msg}</p>}
    </>
  );
}

export function WithdrawApplication({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  return sure ? (
    <span className="flex flex-wrap items-center gap-2">
      Withdraw your application?
      <button
        type="button"
        className="font-semibold underline"
        onClick={async () => {
          await post({ action: 'withdraw', course_id: courseId });
          router.refresh();
        }}
      >
        Yes, withdraw
      </button>
      <button type="button" className="underline" onClick={() => setSure(false)}>
        Keep it
      </button>
    </span>
  ) : (
    <button type="button" onClick={() => setSure(true)} className="text-sm underline">
      Withdraw application
    </button>
  );
}

type Instr = { mpesa: { paybill: string; account: string; till: string; name: string }; momo: { number: string; name: string } };
type BlockRow = { from: number; to: number; amount: number; paid: boolean; due: string };

/** Pay in full or in parts: M-Pesa or MoMo with a code staff confirm, or online when Paystack is on. */
export function PaySection(p: { courseId: string; plan: 'full' | 'parts'; parts: number; dueUsd: number; dueKes: string; dueRwf: string; kesAmount: number; rwfAmount: number; pending: number; instructions: Instr; online: boolean; blocks: BlockRow[] }) {
  const router = useRouter();
  const [plan, setPlan] = useState(p.plan);
  const [method, setMethod] = useState<'mpesa' | 'momo'>('mpesa');
  const [code, setCode] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ text: string; good: boolean } | null>(null);
  const m = p.instructions.mpesa;
  const mo = p.instructions.momo;
  const mpesaReady = !!(m.paybill || m.till);
  const momoReady = !!mo.number;

  useEffect(() => {
    setAmount(String(method === 'mpesa' ? p.kesAmount : p.rwfAmount));
  }, [method, p.kesAmount, p.rwfAmount]);

  const choose = async (next: 'full' | 'parts') => {
    setPlan(next);
    await post({ action: 'plan', course_id: p.courseId, plan: next });
    router.replace(`/dashboard/access?course=${p.courseId}&plan=${next}#pay`);
    router.refresh();
  };

  return (
    <div className="mt-3 space-y-4">
      {p.parts > 1 && (
        <div className="grid grid-cols-2 gap-2">
          {(['full', 'parts'] as const).map((x) => (
            <button key={x} type="button" onClick={() => choose(x)} className={`rounded-2xl border px-3 py-3 text-sm font-semibold ${plan === x ? 'border-gold bg-gold/15 text-ink' : 'border-border bg-white text-ink/70'}`}>
              {x === 'full' ? T.optPayFull : p.parts === 3 ? T.optPayParts : `Pay in ${p.parts} parts`}
            </button>
          ))}
        </div>
      )}
      {plan === 'parts' && p.blocks.length > 1 && (
        <ol className="space-y-1 rounded-2xl bg-card p-3 text-sm text-ink/80">
          {p.blocks.map((b, i) => (
            <li key={i} className="flex justify-between gap-2">
              <span>
                Part {i + 1}: {b.from === b.to ? `week ${b.from}` : `weeks ${b.from}–${b.to}`}
                {i === p.blocks.length - 1 ? ' + certificate' : ''}
              </span>
              <span className="font-semibold">{b.paid ? 'Paid ✓' : `US$${b.amount.toFixed(2)} · due ${b.due}`}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="text-lg font-semibold text-ink">
        {plan === 'parts' ? 'Next part' : 'To pay'}: US${p.dueUsd.toFixed(2)} <span className="text-base font-normal text-ink/60">({p.dueKes} or {p.dueRwf})</span>
      </p>
      {p.pending > 0 && <p className="rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-900">{T.pay.waiting}</p>}

      {p.online && (
        <button
          type="button"
          disabled={!!busy}
          onClick={async () => {
            setBusy('online');
            const r = await post({ action: 'online', course_id: p.courseId, plan, currency: 'KES' });
            if (r.url) window.location.href = r.url;
            else {
              setMsg({ text: r.error ?? 'It could not start.', good: false });
              setBusy('');
            }
          }}
          className={`${btn} w-full bg-ink text-white`}
        >
          {busy === 'online' ? 'Opening…' : `${T.pay.online} · ${p.dueKes}`}
        </button>
      )}

      <div className="rounded-2xl border border-border p-4">
        <div className="grid grid-cols-2 gap-2">
          {(['mpesa', 'momo'] as const).map((x) => (
            <button key={x} type="button" onClick={() => setMethod(x)} className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${method === x ? 'bg-ink text-white' : 'bg-card text-ink'}`}>
              {x === 'mpesa' ? 'M-Pesa (Kenya)' : 'MTN MoMo (Rwanda)'}
            </button>
          ))}
        </div>
        {(method === 'mpesa' ? mpesaReady : momoReady) ? (
          <>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink/80">
              {method === 'mpesa' ? (
                m.paybill ? (
                  <>
                    <li>Open M-Pesa, choose Lipa na M-Pesa, then Pay Bill.</li>
                    <li>
                      Business number: <b>{m.paybill}</b>. Account: <b>{m.account || 'your phone number'}</b>.
                    </li>
                  </>
                ) : (
                  <>
                    <li>Open M-Pesa, choose Lipa na M-Pesa, then Buy Goods and Services.</li>
                    <li>
                      Till number: <b>{m.till}</b>
                      {m.name ? ` (${m.name})` : ''}.
                    </li>
                  </>
                )
              ) : (
                <li>
                  Send <b>{p.dueRwf}</b> by MoMo to <b>{mo.number}</b>
                  {mo.name ? ` (${mo.name})` : ''}.
                </li>
              )}
              <li>Pay {method === 'mpesa' ? p.dueKes : p.dueRwf}, then copy the code from the confirmation message.</li>
            </ol>
            <form
              className="mt-3 grid gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy('manual');
                const r = await post({ action: 'manual', course_id: p.courseId, method, code, amount: Number(amount) });
                setBusy('');
                setMsg({ text: r.message ?? r.error ?? '', good: r.ok });
                if (r.ok) {
                  setCode('');
                  router.refresh();
                }
              }}
            >
              <label className="text-sm font-semibold text-ink">
                {T.pay.codeLabel}
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required autoCapitalize="characters" placeholder="QK7H2XR4PL" className="mt-1 w-full rounded-xl border border-border px-3 py-3 font-mono text-base tracking-wider" />
              </label>
              <label className="text-sm font-semibold text-ink">
                {T.pay.amountLabel} ({method === 'mpesa' ? 'KES' : 'RWF'})
                <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" required className="mt-1 w-full rounded-xl border border-border px-3 py-3 text-base" />
              </label>
              <button type="submit" disabled={busy === 'manual'} className={`${btn} bg-gold text-ink`}>
                {busy === 'manual' ? 'Sending…' : T.pay.sendCode}
              </button>
            </form>
          </>
        ) : (
          <p className="mt-3 text-sm text-ink/70">{T.pay.notSet}</p>
        )}
      </div>
      {msg && <p className={`text-sm ${msg.good ? 'text-emerald-800' : 'text-red-700'}`}>{msg.text}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ the application form
type Answers = { name: string; phone: string; email: string; country: string; county: string; age: string; doing: string; internet: string; afford: string; why: string; pledge: boolean; referral: string };
type Tier = 'full' | 'p80' | 'p50';

function Choice({ options, value, onChange }: { options: readonly string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} className={`rounded-2xl border px-4 py-3 text-left text-base ${value === o ? 'border-gold bg-gold/15 font-semibold text-ink' : 'border-border bg-white text-ink/80'}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function ApplyForm(p: { courseId: string; courseTitle: string; initial: Partial<Answers>; tier: Tier | null; fullLeft: boolean; partialLeft: boolean; voiceReady: boolean; hasVoice: boolean }) {
  const router = useRouter();
  const f = T.form;
  const [a, setA] = useState<Answers>({ name: '', phone: '', email: '', country: 'Kenya', county: '', age: '', doing: '', internet: '', afford: '', why: '', pledge: false, referral: '', ...p.initial });
  const [tier, setTier] = useState<Tier | null>(p.tier);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState<'none' | 'recording' | 'saved'>(p.hasVoice ? 'saved' : 'none');
  const rec = useRef<MediaRecorder | null>(null);
  const first = useRef(true);
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((x) => ({ ...x, [k]: v }));

  // Save as they go (a moment after they stop typing).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      const r = await post({ action: 'save', course_id: p.courseId, answers: a, tier });
      setSaved(r.ok ? f.saved : '');
    }, 900);
    return () => clearTimeout(t);
  }, [a, tier, p.courseId, f.saved]);

  const record = async () => {
    if (voice === 'recording') {
      rec.current?.stop();
      return;
    }
    setErr('');
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) return setErr('We could not use your microphone. You can write your answer instead.');
    const chunks: Blob[] = [];
    const mr = new MediaRecorder(stream);
    rec.current = mr;
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      await post({ action: 'save', course_id: p.courseId, answers: a, tier });
      const u = await post({ action: 'voice_url', course_id: p.courseId });
      if (!u.url || !u.path) {
        setVoice('none');
        return setErr(u.error ?? 'The voice note could not be saved.');
      }
      const up = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': 'audio/webm' }, body: new Blob(chunks, { type: 'audio/webm' }) }).catch(() => null);
      if (!up?.ok) {
        setVoice('none');
        return setErr('The voice note could not be uploaded. Check your internet and try again.');
      }
      await post({ action: 'save', course_id: p.courseId, answers: a, tier, voice_path: u.path });
      setVoice('saved');
    };
    mr.start();
    setVoice('recording');
    setTimeout(() => mr.state === 'recording' && mr.stop(), 120_000);
  };

  if (done)
    return (
      <div className="rounded-3xl bg-emerald-50 p-6 text-emerald-900">
        <p className="text-lg font-semibold">{done}</p>
        <button type="button" onClick={() => router.push(`/dashboard/access?course=${p.courseId}`)} className={`${btn} mt-4 bg-ink text-white`}>
          See my application
        </button>
      </div>
    );

  const q = 'font-serif text-lg font-semibold text-ink';
  const input = 'mt-1 w-full rounded-xl border border-border px-3 py-3 text-base';
  return (
    <form
      className="space-y-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr('');
        await post({ action: 'save', course_id: p.courseId, answers: a, tier });
        const r = await post({ action: 'submit', course_id: p.courseId, answers: a, tier });
        setBusy(false);
        if (r.ok) setDone(r.message ?? T.received);
        else setErr(r.error ?? 'Something went wrong.');
      }}
    >
      <section>
        <h2 className={q}>1. {f.q1}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {f.name}
            <input value={a.name} onChange={(e) => set('name', e.target.value)} className={input} autoComplete="name" />
          </label>
          <label className="text-sm font-semibold">
            {f.phone}
            <input value={a.phone} onChange={(e) => set('phone', e.target.value)} className={input} inputMode="tel" autoComplete="tel" placeholder="07…" />
          </label>
          <label className="text-sm font-semibold">
            {f.email}
            <input value={a.email} onChange={(e) => set('email', e.target.value)} className={input} inputMode="email" autoComplete="email" />
          </label>
          <label className="text-sm font-semibold">
            {f.country}
            <select value={a.country} onChange={(e) => set('country', e.target.value)} className={input}>
              {['Kenya', 'Rwanda', 'Uganda', 'Tanzania', 'Other'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            {f.county}
            <input value={a.county} onChange={(e) => set('county', e.target.value)} className={input} />
          </label>
        </div>
      </section>
      <section>
        <h2 className={q}>2. {f.q2}</h2>
        <div className="mt-3">
          <Choice options={f.ages} value={a.age} onChange={(v) => set('age', v)} />
        </div>
      </section>
      <section>
        <h2 className={q}>3. {f.q3}</h2>
        <div className="mt-3">
          <Choice options={f.doing} value={a.doing} onChange={(v) => set('doing', v)} />
        </div>
      </section>
      <section>
        <h2 className={q}>4. {f.q4}</h2>
        <div className="mt-3">
          <Choice options={f.internet} value={a.internet} onChange={(v) => set('internet', v)} />
        </div>
      </section>
      <section>
        <h2 className={q}>5. {f.q5}</h2>
        <div className="mt-3">
          <Choice options={f.afford} value={a.afford} onChange={(v) => set('afford', v)} />
        </div>
      </section>
      <section>
        <h2 className={q}>6. {f.q6}</h2>
        {!p.fullLeft && p.partialLeft && <p className="mt-2 rounded-xl bg-gold/15 px-3 py-2 text-sm">{T.fullTaken}</p>}
        {!p.fullLeft && !p.partialLeft && <p className="mt-2 rounded-xl bg-gold/15 px-3 py-2 text-sm">{T.allTaken}</p>}
        <div className="mt-3 grid gap-2">
          {(['full', 'p80', 'p50'] as const).map((t) => {
            const off = t === 'full' ? !p.fullLeft && p.partialLeft : false;
            return (
              <button key={t} type="button" disabled={off} onClick={() => setTier(t)} className={`rounded-2xl border px-4 py-3 text-left disabled:opacity-40 ${tier === t ? 'border-gold bg-gold/15' : 'border-border bg-white'}`}>
                <span className="block font-semibold text-ink">{T.tiers[t].name}</span>
                <span className="text-sm text-ink/70">{T.tiers[t].short}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <h2 className={q}>7. {f.q7}</h2>
        <p className="mt-1 text-sm text-ink/60">{f.q7hint}</p>
        <textarea value={a.why} onChange={(e) => set('why', e.target.value)} rows={5} className={input} />
        {p.voiceReady && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={record} className={`rounded-full px-4 py-2 text-sm font-semibold ${voice === 'recording' ? 'bg-red-600 text-white' : 'bg-card text-ink'}`}>
              {voice === 'recording' ? '■ Stop recording' : voice === 'saved' ? '🎤 Record again' : '🎤 Record a voice note'}
            </button>
            {voice === 'saved' && <span className="text-sm text-emerald-800">Voice note saved ✓</span>}
          </div>
        )}
      </section>
      <section>
        <label className="flex items-start gap-3 rounded-2xl bg-card p-4 text-base text-ink">
          <input type="checkbox" checked={a.pledge} onChange={(e) => set('pledge', e.target.checked)} className="mt-1 h-5 w-5 accent-[#C97A2B]" />
          <span>
            <b>8.</b> {f.q8}
          </span>
        </label>
      </section>
      <section>
        <h2 className={q}>9. {f.q9}</h2>
        <input value={a.referral} onChange={(e) => set('referral', e.target.value.toUpperCase())} className={`${input} font-mono uppercase`} placeholder="AMINA-7K3Q" />
      </section>
      {err && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-800">{err}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className={`${btn} bg-gold text-ink`}>
          {busy ? 'Sending…' : f.submit}
        </button>
        {saved && <span className="text-sm text-ink/55">{saved} ✓</span>}
      </div>
    </form>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const post = async (body: Record<string, unknown>) => {
  const r = await fetch('/api/admin/tutors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : { error: 'You are offline.' };
  return { ok: Boolean(r?.ok), ...d } as Record<string, unknown> & { ok: boolean; error?: string; message?: string };
};

const PERSONAS: [string, string][] = [
  ['', 'Me (I type as the learner)'],
  ['shy', 'Shy beginner'],
  ['confused', 'Confused learner'],
  ['fast', 'Fast learner'],
  ['offtopic', 'Off-topic learner'],
  ['noisy', 'Noisy late joiner'],
  ['wrong', 'Confidently wrong learner'],
];
const FLAG: Record<string, string> = { unsure: 'flagged: not sure', refused: 'flagged: refused', safety: 'flagged: SAFETY', minor: 'flagged: under 18', conduct: 'flagged: conduct' };

/** A text rehearsal with the tutor (candidate playbook), as yourself or with a simulated learner. Corrections become proposed rules. */
export function Rehearsal({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<{ role: 'user' | 'assistant'; content: string; note?: string }[]>([]);
  const [input, setInput] = useState('');
  const [persona, setPersona] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [correction, setCorrection] = useState('');
  const [coachMsg, setCoachMsg] = useState('');

  async function turn() {
    setErr('');
    const base = msgs.map(({ role, content }) => ({ role, content }));
    if (!persona && !input.trim()) return;
    const sent = persona ? base : [...base, { role: 'user' as const, content: input.trim() }];
    setBusy(true);
    const d = await post({ action: 'rehearse', slug, persona: persona || undefined, messages: sent });
    setBusy(false);
    if (!d.ok) return setErr(d.error ?? 'No reply.');
    const next = [...msgs];
    if (persona && d.learner) next.push({ role: 'user', content: String(d.learner), note: PERSONAS.find((p) => p[0] === persona)?.[1] });
    else next.push({ role: 'user', content: input.trim() });
    next.push({ role: 'assistant', content: String(d.reply), note: [d.flag && d.flag !== 'none' ? `${FLAG[String(d.flag)] ?? d.flag}: ${d.flag_reason}` : '', (d.sources as string[] | undefined)?.length ? `used: ${(d.sources as string[]).join(', ')}` : 'no course knowledge matched'].filter(Boolean).join(' · ') });
    setMsgs(next);
    setInput('');
  }

  async function coach() {
    if (!correction.trim()) return;
    const d = await post({ action: 'coach_propose', slug, correction, from_session: 'text rehearsal' });
    setCoachMsg(d.ok ? (d.message ?? 'Proposed.') : (d.error ?? 'Not saved.'));
    if (d.ok) {
      setCorrection('');
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="max-h-[28rem] space-y-3 overflow-y-auto rounded-2xl bg-card p-4">
        {!msgs.length && <p className="text-sm text-ink/55">Start the rehearsal: type as a learner, or pick a simulated learner and press Next turn. {name} uses the newest playbook version.</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'text-right' : ''}>
            <p className={`inline-block max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-left text-sm ${m.role === 'user' ? 'bg-white ring-1 ring-border' : 'bg-ink text-white'}`}>
              <b className={`block text-xs ${m.role === 'user' ? 'text-tan' : 'text-gold'}`}>{m.role === 'user' ? m.note ?? 'Learner (you)' : name}</b>
              {m.content}
            </p>
            {m.role === 'assistant' && m.note && <p className="mt-1 text-xs text-ink/50">{m.note}</p>}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <select value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Who is the learner" className="rounded-xl border border-border bg-white px-3 py-2 text-sm">
          {PERSONAS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        {!persona && <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !busy && turn()} placeholder="Say something as the learner…" className="min-w-0 flex-1 rounded-xl border border-border bg-white px-3 py-2 text-sm" />}
        <button type="button" onClick={turn} disabled={busy} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {busy ? 'Thinking…' : persona ? 'Next turn' : 'Send'}
        </button>
        {msgs.length > 0 && (
          <button type="button" onClick={() => setMsgs([])} className="rounded-full px-4 py-2 text-sm font-semibold text-ink/60 hover:text-ink">
            Start again
          </button>
        )}
      </div>
      {err && <p className="text-sm font-semibold text-red-700">{err}</p>}
      <div className="rounded-2xl border border-border p-4">
        <p className="text-sm font-semibold text-ink">Coach {name}</p>
        <p className="text-xs text-ink/55">Write what {name} should do differently. It becomes a proposed rule below, for you to approve or edit.</p>
        <textarea value={correction} onChange={(e) => setCorrection(e.target.value)} rows={2} placeholder='For example: "Explain cell references with a mobile money statement example." or "Never say easy."' className="mt-2 w-full rounded-xl border border-border px-3 py-2 text-sm" />
        <button type="button" onClick={coach} className="mt-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          Propose a rule
        </button>
        {coachMsg && <p className="mt-2 text-sm text-ink/70">{coachMsg}</p>}
      </div>
    </div>
  );
}

/** Runs the certification exam a few cases at a time, with progress, then shows the result. */
export function ExamRunner({ slug, candidate, current }: { slug: string; candidate: number; current: number }) {
  const router = useRouter();
  const [version, setVersion] = useState(candidate);
  const [engine, setEngine] = useState<'text' | 'voice'>('text');
  const [state, setState] = useState<{ done: number; total: number } | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setMsg('');
    const s = await post({ action: 'exam_start', slug, playbook_version: version, engine });
    if (!s.ok) {
      setBusy(false);
      return setMsg(s.error ?? 'Could not start.');
    }
    const runId = String(s.run_id);
    setState({ done: 0, total: Number(s.total) });
    for (let tries = 0; tries < 60; tries++) {
      const p = await post({ action: 'exam_page', run_id: runId });
      if (!p.ok) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      setState({ done: Number(p.done), total: Number(p.total) });
      if (p.finished) break;
    }
    const f = await post({ action: 'exam_finish', run_id: runId });
    setBusy(false);
    setMsg(f.message ?? f.error ?? '');
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="text-sm text-ink/70">
        Playbook version{' '}
        <select value={version} onChange={(e) => setVersion(Number(e.target.value))} disabled={busy} className="rounded-lg border border-border bg-white px-2 py-1">
          {Array.from({ length: candidate }, (_, i) => candidate - i).map((v) => (
            <option key={v} value={v}>
              v{v}
              {v === current ? ' (current)' : v === candidate ? ' (newest)' : ''}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-ink/70">
        Exam on{' '}
        <select value={engine} onChange={(e) => setEngine(e.target.value as 'text' | 'voice')} disabled={busy} className="rounded-lg border border-border bg-white px-2 py-1">
          <option value="text">Written answers (certifies)</option>
          <option value="voice">Voice class model (what it uses in live classes)</option>
        </select>
      </label>
      <button type="button" onClick={run} disabled={busy} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50">
        {busy ? 'Running the exam…' : 'Run the exam'}
      </button>
      {state && busy && (
        <span className="text-sm text-ink/70">
          {state.done} of {state.total} cases
        </span>
      )}
      {msg && <p className="w-full text-sm font-semibold text-ink">{msg}</p>}
    </div>
  );
}

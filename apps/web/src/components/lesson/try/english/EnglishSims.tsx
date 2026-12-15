'use client';

import { useEffect, useRef, useState } from 'react';
import { PracticeFrame, Toast } from '../shared';
import { savePractice } from '../TypingTrainer';
import { SidePanel, useTaskRunner, type MobileTask } from '../mobile/shared';

/**
 * English Level 1 practice (online learners, phones, weak data): listen-sim, speak-sim,
 * sentence-builder, word-match, dictation, writing-box and email-sim "write". Audio comes from
 * files made once by the loader (audio_url); if one is missing, the phone's own voice reads it.
 * Speech goes to /api/practice-ai/transcribe; feedback from /api/practice-ai. Every speaking
 * task can be typed instead. Checks: content/courses/english-level-1/NEW_CHECKS.md.
 */

type Country = 'KE' | 'RW';
type Report = { fact: (...f: string[]) => void; count: (k: string, n: number) => void; say: (t: string, tone?: 'good' | 'bad' | 'info') => void; nodeId?: string };
/** The learner's own recording: Kenyan learners get the Kenya version where a line has one. */
const au = (o: { audio_url?: string | null; audio_url_ke?: string | null }, c: Country) => (c === 'KE' && o.audio_url_ke ? o.audio_url_ke : o.audio_url);

/** "4,000 francs. (Kenya: 800 shillings.)" → the learner's own version. */
export function localise(t: string, country: Country) {
  const m = /^(.*?)\s*\(Kenya:\s*(.*?)\)\s*$/.exec(t);
  if (!m) return t;
  return country === 'KE' ? m[2] : m[1];
}
const clean = (t: string) => t.replace(/^\((fast|muted)\)\s*/i, '');
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9@._/'-]+/g, ' ').trim();
const words = (t: string) => norm(t).split(/\s+/).filter(Boolean);

// ---------------------------------------------------------------- audio
function speak(text: string, url?: string | null, fast = false) {
  if (url) {
    const a = new Audio(url);
    a.playbackRate = fast ? 1.35 : 1;
    void a.play().catch(() => speak(text, null, fast));
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  u.rate = fast ? 1.25 : 0.85;
  window.speechSynthesis.speak(u);
}

function PlayButton({ text, url, limit = 3, note }: { text: string; url?: string | null; limit?: number; note?: string | null }) {
  const [plays, setPlays] = useState(0);
  if (note) return <p className="rounded-xl bg-card px-3 py-2 text-sm italic text-ink/70">{note}</p>;
  const left = limit - plays;
  return (
    <button
      type="button"
      disabled={left <= 0}
      onClick={() => {
        speak(text, url);
        setPlays((p) => p + 1);
      }}
      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
    >
      ▶ Listen {left < limit && <span className="text-white/60">({left} left)</span>}
    </button>
  );
}

// ---------------------------------------------------------------- recorder
function useRecorder(onText: (text: string, seconds: number) => void, onError: (m: string) => void) {
  const [state, setState] = useState<'idle' | 'rec' | 'wait'>('idle');
  const rec = useRef<MediaRecorder | null>(null);
  const started = useRef(0);
  const toggle = async () => {
    if (state === 'rec') return rec.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const seconds = (Date.now() - started.current) / 1000;
        setState('wait');
        const form = new FormData();
        form.append('audio', new Blob(chunks, { type: r.mimeType }));
        form.append('language', 'en');
        try {
          const res = await fetch('/api/practice-ai/transcribe', { method: 'POST', body: form });
          const j = await res.json();
          if (!res.ok) throw new Error(j.error);
          onText(j.text ?? '', seconds);
        } catch (e) {
          onError(`${(e as Error).message || 'We could not hear that.'} You can type instead.`);
        }
        setState('idle');
      };
      rec.current = r;
      started.current = Date.now();
      r.start();
      setState('rec');
    } catch {
      onError('The microphone is not available. Type your answer instead.');
    }
  };
  return { state, toggle };
}

function MicOrType({ onAnswer, say, placeholder = 'Or type it here', long = false }: { onAnswer: (text: string, seconds: number, typed: boolean) => void; say: Report['say']; placeholder?: string; long?: boolean }) {
  const [typed, setTyped] = useState('');
  const { state, toggle } = useRecorder((t, s) => onAnswer(t, s, false), (m) => say(m, 'bad'));
  return (
    <div className="mt-2 flex flex-wrap items-start gap-2">
      <button type="button" onClick={toggle} disabled={state === 'wait'} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${state === 'rec' ? 'animate-pulse bg-red-600 text-white' : 'bg-gold text-ink'}`}>
        🎤 {state === 'rec' ? 'Stop' : state === 'wait' ? 'Listening…' : 'Speak'}
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!typed.trim()) return;
          onAnswer(typed, long ? Math.max(45, typed.split(/\s+/).length * 0.5) : 3, true);
          setTyped('');
        }}
        className="flex min-w-[12rem] flex-1 gap-2"
      >
        {long ? (
          <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={4} placeholder={placeholder} className="min-w-0 flex-1 rounded-xl border-2 border-border px-3 py-2 text-sm outline-none focus:border-gold" />
        ) : (
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 rounded-xl border-2 border-border px-3 py-2 text-sm outline-none focus:border-gold" />
        )}
        <button type="submit" className="rounded-xl border-2 border-border px-3 text-sm font-semibold hover:border-gold">
          Send
        </button>
      </form>
    </div>
  );
}

async function ai<T>(body: unknown): Promise<T> {
  const res = await fetch('/api/practice-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('offline');
  return res.json();
}

// ---------------------------------------------------------------- listen-sim
type ListenItem = { audio_text?: string; audio_url?: string | null; audio_url_ke?: string | null; audio_note?: string | null; q?: string; options?: string[]; answer: string; start?: string; level?: string };
type ListenBlock = { mode?: string; items?: ListenItem[]; audio_text?: string; audio_url?: string | null; audio_url_ke?: string | null; questions?: ListenItem[]; map_places?: string[]; answer?: string[] | string; plays?: number };

function Choices({ item, onPick, picked }: { item: ListenItem; onPick: (o: string) => void; picked?: string }) {
  return (
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      {(item.options ?? []).map((o) => (
        <button
          key={o}
          type="button"
          disabled={picked !== undefined}
          onClick={() => onPick(o)}
          className={`rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold ${picked === undefined ? 'border-border bg-white hover:border-gold' : o === item.answer ? 'border-emerald-500 bg-emerald-50' : picked === o ? 'border-red-400 bg-red-50' : 'border-border bg-white opacity-60'}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const PEOPLE = [
  { id: 'person-1', hint: 'tall, glasses' },
  { id: 'person-2', hint: 'short, long braids' },
  { id: 'person-3', hint: 'short beard' },
  { id: 'person-4', hint: 'short hair, a book' },
];
function PeoplePicture({ onPick, chosen }: { onPick: (id: string) => void; chosen?: string }) {
  const Person = ({ i }: { i: number }) => {
    const x = 70 + i * 150;
    const h = [210, 150, 185, 175][i];
    const top = 260 - h;
    return (
      <g onClick={() => onPick(PEOPLE[i].id)} className="cursor-pointer" role="button" aria-label={`Person ${i + 1}`}>
        <rect x={x - 55} y={10} width={110} height={262} rx={14} fill={chosen === PEOPLE[i].id ? '#fde9c4' : 'transparent'} />
        {i === 1 && <path d={`M${x - 20} ${top + 10} q-12 60 -6 110 M${x + 20} ${top + 10} q12 60 6 110`} stroke="#2b1d12" strokeWidth="7" fill="none" strokeLinecap="round" />}
        <circle cx={x} cy={top + 22} r={22} fill="#8d5a3b" />
        {i === 0 && <path d={`M${x - 16} ${top + 20} h12 m8 0 h12`} stroke="#111" strokeWidth="3" />}
        {i === 0 && (
          <>
            <circle cx={x - 9} cy={top + 20} r={6} fill="none" stroke="#111" strokeWidth="2.5" />
            <circle cx={x + 9} cy={top + 20} r={6} fill="none" stroke="#111" strokeWidth="2.5" />
          </>
        )}
        {i === 2 && <path d={`M${x - 16} ${top + 28} q16 22 32 0`} fill="#2b1d12" />}
        {i === 3 && <path d={`M${x - 22} ${top + 14} q22 -26 44 0`} fill="#2b1d12" />}
        <rect x={x - 26} y={top + 46} width={52} height={h - 90} rx={18} fill={['#1d4f91', '#c97a2b', '#4f8f2f', '#7a3e8f'][i]} />
        <rect x={x - 20} y={top + h - 46} width={14} height={46} fill="#2b2b2b" />
        <rect x={x + 6} y={top + h - 46} width={14} height={46} fill="#2b2b2b" />
        {i === 3 && <rect x={x + 22} y={top + 70} width={22} height={28} rx={3} fill="#e8a93c" stroke="#7a5426" />}
        <text x={x} y={290} textAnchor="middle" fontSize="16" fontWeight="700" fill="#17140f">
          {i + 1}
        </text>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 600 300" className="mt-3 w-full max-w-xl rounded-2xl bg-[#f6efe2]">
      <rect x="0" y="262" width="600" height="38" fill="#e6d7bd" />
      {[0, 1, 2, 3].map((i) => (
        <Person key={i} i={i} />
      ))}
    </svg>
  );
}

const TOWN: Record<string, [number, number, string]> = {
  market: [1, 0, '🧺'],
  school: [0, 1, '🏫'],
  'school-2': [2, 2, '🏫'],
  'health centre': [2, 0, '🏥'],
  hospital: [0, 2, '🏨'],
  church: [1, 2, '⛪'],
  mosque: [3, 1, '🕌'],
  'big hotel': [3, 0, '🏢'],
  restaurant: [3, 2, '🍽️'],
};
const STREET: Record<string, [number, number]> = {
  'bus station': [0, 2],
  church: [1, 2],
  pharmacy: [1, 0],
  market: [3, 2],
  'post office': [2, 1],
  bank: [3, 1],
  hotel: [3, 0],
  school: [0, 0],
  'health centre': [0, 1],
};

function ListenCore({ block, country, r, placement }: { block: ListenBlock; country: Country; r: Report; placement?: boolean }) {
  const mode = block.mode ?? 'dialogue';
  const items = block.items ?? block.questions ?? [];
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [clock, setClock] = useState<Record<number, { h: number; m: number }>>({});
  const [mapSel, setMapSel] = useState<Set<string>>(new Set());
  const [round, setRound] = useState(0);
  const correct = (p: Record<number, string>) => items.filter((it, i) => p[i] !== undefined && norm(p[i]) === norm(it.answer)).length;
  const choose = (i: number, o: string) => {
    const next = { ...picked, [i]: o };
    setPicked(next);
    r.count('listening_correct', correct(next));
    r.count('items_correct', correct(next));
    if (Object.keys(next).length === items.length) {
      r.fact('listening_answered');
      if (placement) {
        const ok = correct(next);
        savePractice(r.nodeId, 'placement', { listening_level: Math.min(4, 1 + ok) });
        r.count('listening_level', Math.min(4, 1 + ok));
      }
    }
  };
  const retry = Object.keys(picked).length === items.length && correct(picked) < items.length && !placement;

  if (mode === 'map') {
    const answer = new Set(Array.isArray(block.answer) ? block.answer : []);
    return (
      <div>
        <PlayButton text={block.audio_text ?? ''} url={au(block, country)} />
        <div className="mt-3 grid max-w-lg grid-cols-4 gap-2">
          {Array.from({ length: 12 }).map((_, cell) => {
            const place = Object.entries(TOWN).find(([, [x, y]]) => y * 4 + x === cell)?.[0];
            if (!place) return <div key={cell} className="h-20 rounded-xl bg-[#e3eed5]" />;
            const on = mapSel.has(place);
            return (
              <button
                key={cell}
                type="button"
                onClick={() => setMapSel((s) => (s.has(place) ? new Set([...s].filter((x) => x !== place)) : new Set([...s, place])))}
                className={`flex h-20 flex-col items-center justify-center rounded-xl border-2 text-xs font-semibold ${on ? 'border-gold bg-gold/20' : 'border-border bg-white'}`}
              >
                <span className="text-2xl">{TOWN[place][2]}</span>
                {place.replace('-2', ' (2)')}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            const ok = mapSel.size === answer.size && [...mapSel].every((x) => answer.has(x));
            if (ok) r.fact('map_correct');
            else r.say(`Not quite. Listen again: ${[...answer].filter((x) => !mapSel.has(x)).length} place(s) missing, ${[...mapSel].filter((x) => !answer.has(x)).length} extra.`, 'bad');
          }}
          className="mt-3 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white"
        >
          Check my map
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4" key={round}>
      {block.audio_text && !block.items && <PlayButton text={localise(block.audio_text, country)} url={au(block, country)} limit={block.plays ?? (placement ? 2 : 3)} />}
      {items.map((it, i) => {
        const text = localise(it.audio_text ?? '', country);
        const showPlay = it.audio_text !== undefined && (i === 0 || it.audio_text !== '(same audio)');
        return (
          <div key={i} className="rounded-2xl border border-border bg-white p-4">
            {showPlay && <PlayButton text={text} url={au(it, country)} note={it.audio_note} />}
            {it.q && <p className="mt-2 font-semibold text-ink">{i + 1}. {it.q}</p>}
            {mode === 'clock' ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select value={clock[i]?.h ?? 12} onChange={(e) => setClock((c) => ({ ...c, [i]: { h: Number(e.target.value), m: c[i]?.m ?? 0 } }))} aria-label="Hour" className="rounded-lg border-2 border-border px-2 py-1">
                  {Array.from({ length: 12 }, (_, k) => k + 1).map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
                :
                <select value={clock[i]?.m ?? 0} onChange={(e) => setClock((c) => ({ ...c, [i]: { h: c[i]?.h ?? 12, m: Number(e.target.value) } }))} aria-label="Minutes" className="rounded-lg border-2 border-border px-2 py-1">
                  {Array.from({ length: 12 }, (_, k) => k * 5).map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, '0')}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={picked[i] !== undefined}
                  onClick={() => {
                    const [ah, am] = it.answer.split(':').map(Number);
                    const v = clock[i] ?? { h: 12, m: 0 };
                    const ok = v.h % 12 === ah % 12 && v.m === am;
                    choose(i, ok ? it.answer : `${v.h}:${v.m}`);
                    if (!ok) r.say(`Not quite: it was ${it.answer}.`, 'bad');
                  }}
                  className="rounded-lg bg-ink px-3 py-1 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {picked[i] === undefined ? 'Set' : norm(picked[i]) === norm(it.answer) ? '✓' : '✗'}
                </button>
              </div>
            ) : mode === 'pick-picture' ? (
              <>
                <PeoplePicture chosen={picked[i]} onPick={(id) => picked[i] === undefined && choose(i, id)} />
                {picked[i] !== undefined && <p className="text-sm">{picked[i] === it.answer ? '✓ Right!' : `✗ It was person ${it.answer.slice(-1)}.`}</p>}
              </>
            ) : mode === 'follow-map' ? (
              <div className="mt-2 grid max-w-md grid-cols-4 gap-1.5">
                {Array.from({ length: 12 }).map((_, cell) => {
                  const place = Object.entries(STREET).find(([, [x, y]]) => y * 4 + x === cell)?.[0];
                  if (!place) return <div key={cell} className="h-14 rounded-lg bg-[#d9d2c3]" />;
                  const isStart = place === it.start;
                  return (
                    <button
                      key={cell}
                      type="button"
                      disabled={picked[i] !== undefined || isStart}
                      onClick={() => choose(i, place)}
                      className={`h-14 rounded-lg border-2 text-[0.65rem] font-semibold ${isStart ? 'border-ink bg-ink text-white' : picked[i] === place ? (place === it.answer ? 'border-emerald-500 bg-emerald-50' : 'border-red-400 bg-red-50') : 'border-border bg-white hover:border-gold'}`}
                    >
                      {isStart ? `📍 ${place}` : place}
                    </button>
                  );
                })}
              </div>
            ) : (
              <Choices item={it} picked={picked[i]} onPick={(o) => choose(i, o)} />
            )}
          </div>
        );
      })}
      {retry && (
        <button
          type="button"
          onClick={() => {
            setPicked({});
            setClock({});
            setRound((x) => x + 1);
          }}
          className="rounded-full border-2 border-border px-4 py-2 text-sm font-semibold"
        >
          ↻ Try again
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- speak-sim
type SpeakBlock = { mode?: string; phrases?: string[]; clocks?: string[]; min_seconds?: number; max_seconds?: number; script?: string[]; script_audio?: (string | null)[]; script_audio_ke?: (string | null)[]; instructions?: string };
const NUM = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function clockWords(t: string) {
  const [h, m] = t.split(':').map(Number);
  const hw = NUM[h % 12];
  const next = NUM[(h + 1) % 12];
  if (m === 0) return [`${hw} o'clock`, `${h} o'clock`, `${h}:00`, hw];
  if (m === 30) return [`half past ${hw}`, `${hw} thirty`, `${h}:30`];
  if (m === 15) return [`quarter past ${hw}`, `${hw} fifteen`, `${h}:15`];
  if (m === 45) return [`quarter to ${next}`, `${hw} forty five`, `${hw} forty-five`, `${h}:45`];
  return [`${h}:${m}`];
}
function phraseOk(target: string, said: string) {
  if (/^your own/i.test(target)) return said.trim().length >= 2;
  const letters = /^([A-Z]-)+[A-Z]$/.test(target);
  if (letters) return said.toUpperCase().replace(/[^A-Z]/g, '') === target.replace(/-/g, '');
  const t = words(target);
  const s = new Set(words(said));
  return t.filter((w) => s.has(w)).length / t.length >= 0.7;
}

function SpeakCore({ block, country, r, tasks }: { block: SpeakBlock; country: Country; r: Report; tasks: MobileTask[] }) {
  const mode = block.mode ?? 'phrases';
  const targets = block.phrases ?? (block.clocks ?? []).map((c) => `__clock__${c}`);
  const [done, setDone] = useState<Record<number, string>>({});
  const [turns, setTurns] = useState<{ who: 'tutor' | 'me'; text: string; tip?: string }[]>(() => (block.script?.length ? [{ who: 'tutor', text: localise(clean(block.script[0]), country) }] : []));
  const [line, setLine] = useState(0);
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const phraseChecks = tasks.filter((t) => t.check.startsWith('phrase_used:'));
  const notePhrases = (all: string) => {
    // "phrase_used:private|confidential;phrase_used:thank": every part must be said.
    for (const t of phraseChecks) if (t.check.split(';').every((part) => part.startsWith('phrase_used:') && part.slice(12).split('|').some((p) => all.toLowerCase().includes(p.toLowerCase())))) r.fact(t.check);
  };

  // A short spoken introduction (English for opportunities): the right length, and the 5 parts.
  if (mode === 'monologue') {
    const min = block.min_seconds ?? 20;
    const max = block.max_seconds ?? 60;
    // A business pitch (Entrepreneurship week 7) has its own six parts; otherwise it is a self-introduction.
    const pitch = tasks.some((t) => /pitch/i.test(t.text));
    const PARTS: [string, RegExp][] = pitch
      ? [
          ['a hook', /imagine|did you know|every (day|morning|week)|have you ever|picture this|\?/i],
          ['the problem', /problem|struggle|hard|difficult|waste|lose|losing|no (water|power|market|way)|can'?t|cannot/i],
          ['your solution', /solution|my (business|idea|product|service)|i (sell|offer|make|provide|will)|we (sell|offer|make|provide|will)/i],
          ['your evidence', /i (asked|spoke|talked|tested|sold)|customers? (said|told|paid|bought)|pre-?orders?|out of \d|\d+ (people|customers)|evidence|tested/i],
          ['the money', /price|cost|profit|shillings?|ksh|francs?|rwf|break.?even|\d{2,}/i],
          ['your ask', /i (need|am asking|ask)|looking for|support|invest|mentor|partner|help me|join me/i],
        ]
      : [
      ['your name', /\bmy name\b|\bcall me\b|\bname is\b/i],
      ['where you are from', /\bfrom\b|\blive in\b|\bi live\b/i],
      ['what you do', /\bi work|\bi am a\b|\bi'm a\b|\bstudent|\bfarmer|\bi sell|\bi study|\bi run|\bmy job|\bbusiness/i],
      ['your skills', /\bi can\b|\bskills?\b|\bgood at\b|\bable to\b|\bi know how/i],
      ['your goal', /\bwould like|\bwant to|\bgoal|\bhope to|\bdream|\bbecome|\bplan to/i],
    ];
    return (
      <div>
        <p className="text-sm text-ink/70">
          {pitch
            ? `Tap Speak and give your pitch for ${min} to ${max} seconds: ${PARTS.map(([n]) => n).join(', ')}. Then tap Stop.`
            : `Tap Speak and introduce yourself for ${min} to ${max} seconds: your name, where you are from, what you do, your skills and your goal. Then tap Stop.`}
        </p>
        <MicOrType
          long
          say={r.say}
          placeholder="If your microphone does not work, type what you would say"
          onAnswer={async (text, seconds, typed) => {
            setHeard(text);
            if (typed ? words(text).length >= 30 : seconds >= min && seconds <= max + 5) r.fact('recording_done');
            else r.say(typed ? 'Say a little more: about 30 words or more.' : seconds < min ? `That was ${Math.round(seconds)} seconds. Say a little more: at least ${min} seconds.` : `That was ${Math.round(seconds)} seconds. Keep it shorter: under ${max} seconds.`, 'info');
            let covered = PARTS.filter(([, re]) => re.test(text)).map(([n]) => n);
            try {
              const j = await ai<Record<string, boolean>>({ action: 'covers', topics: PARTS.map(([n]) => n).join(','), message: text });
              covered = [...new Set([...covered, ...PARTS.map(([n]) => n).filter((n) => j[n])])];
            } catch {
              /* offline: the word rules above */
            }
            r.count('parts_covered', covered.length);
            const missing = PARTS.map(([n]) => n).filter((n) => !covered.includes(n));
            if (missing.length) r.say(`Good! You covered ${covered.length} of ${PARTS.length} parts. Also say: ${missing.join(', ')}.`, covered.length >= PARTS.length - 1 ? 'good' : 'info');
          }}
        />
        {heard !== null && <p className="mt-3 rounded-xl bg-card p-3 text-sm">We heard: &ldquo;{heard || '…'}&rdquo;</p>}
      </div>
    );
  }

  if (mode === 'free') {
    return (
      <div>
        <p className="text-sm text-ink/70">Tap Speak, talk, then tap Stop. You can also type what you would say.</p>
        <MicOrType
          long
          say={r.say}
          placeholder="Or type your introduction here"
          onAnswer={async (text, seconds) => {
            setHeard(text);
            const sentences = text.split(/[.!?]+/).filter((s) => s.trim().split(/\s+/).length >= 2).length;
            if (sentences >= 3 || words(text).length >= 15) r.fact('recording_made:3_sentences');
            if (seconds >= 40 && seconds <= 100) r.fact('recording_made:60s');
            else if (tasks.some((t) => t.check === 'recording_made:60s')) r.say(`That was about ${Math.round(seconds)} seconds. Aim for about one minute.`, 'info');
            const cover = tasks.find((t) => t.check.startsWith('recording_covers:'));
            if (cover) {
              const topics = cover.check.slice(17);
              try {
                const j = await ai<Record<string, boolean>>({ action: 'covers', topics, message: text });
                const missing = topics.split(',').filter((t) => !j[t]);
                if (!missing.length) r.fact(cover.check);
                else r.say(`Good! Also talk about: ${missing.join(', ')}.`, 'info');
              } catch {
                if (words(text).length >= 60) r.fact(cover.check);
              }
            }
          }}
        />
        {heard !== null && <p className="mt-3 rounded-xl bg-card p-3 text-sm">We heard: &ldquo;{heard || '…'}&rdquo;</p>}
      </div>
    );
  }

  if (mode === 'dialogue') {
    const script = block.script ?? [];
    const finished = line >= script.length;
    return (
      <div>
        <div className="max-h-80 space-y-2 overflow-y-auto rounded-2xl border border-border bg-white p-3">
          {turns.map((t, i) => (
            <div key={i} className={t.who === 'me' ? 'ml-auto max-w-[80%] text-right' : 'max-w-[85%]'}>
              <p className={`inline-block rounded-2xl px-3 py-2 text-sm ${t.who === 'me' ? 'bg-gold/20' : 'bg-card'}`}>
                {t.who === 'tutor' && '🗣 '}
                {t.text}
              </p>
              {t.tip && <p className="mt-0.5 text-xs text-tan">💡 {t.tip}</p>}
            </div>
          ))}
          {busy && <p className="text-xs text-ink/50">The tutor is listening…</p>}
        </div>
        {!finished && (
          <>
            <button
              type="button"
              onClick={() => {
                const raw = script[line];
                if (/^\(muted\)/i.test(raw)) return r.say('🔇 You can see his lips moving, but there is no sound. What do you say?', 'info');
                speak(localise(clean(raw), country), (country === 'KE' ? block.script_audio_ke?.[line] : null) ?? block.script_audio?.[line], /^\(fast\)/i.test(raw));
              }}
              className="mt-2 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white"
            >
              ▶ Hear the tutor
            </button>
            <MicOrType
              say={r.say}
              placeholder="Or type your answer"
              onAnswer={async (text) => {
                if (!text.trim()) return;
                const mine = [...turns, { who: 'me' as const, text }];
                setTurns(mine);
                notePhrases(mine.filter((t) => t.who === 'me').map((t) => t.text).join(' \n '));
                setBusy(true);
                const next = script[line + 1];
                let res: { relevant?: boolean; tip?: string; say?: string };
                try {
                  res = await ai({ action: 'reply', role: block.instructions, line: localise(clean(script[line]), country), next: next ? localise(clean(next), country) : undefined, message: text });
                } catch {
                  res = { relevant: words(text).length >= 2, say: next ? localise(clean(next), country) : 'Thank you! Goodbye.' };
                }
                setBusy(false);
                if (!res.relevant) {
                  setTurns([...mine, { who: 'tutor', text: 'Sorry, I did not understand. Could you answer my question again?' }]);
                  return;
                }
                const nextLine = next ? (/^\(muted\)/i.test(next) ? '🔇 … (the sound is gone: he is on mute)' : localise(clean(next), country)) : (res.say ?? 'Thank you! Goodbye.');
                setTurns([...mine.slice(0, -1), { who: 'me', text, tip: res.tip || undefined }, { who: 'tutor', text: nextLine }]);
                if (next && !/^\(muted\)/i.test(next)) speak(nextLine, (country === 'KE' ? block.script_audio_ke?.[line + 1] : null) ?? block.script_audio?.[line + 1], /^\(fast\)/i.test(next));
                if (line + 1 >= script.length) r.fact('dialogue_completed');
                setLine((l) => l + 1);
              }}
            />
          </>
        )}
        {finished && <p className="mt-2 text-sm font-semibold text-emerald-700">✓ Conversation finished.</p>}
      </div>
    );
  }

  // Phrases (or clocks) to say.
  return (
    <div className="space-y-3">
      {targets.map((t, i) => {
        const isClock = t.startsWith('__clock__');
        const time = t.slice(9);
        return (
          <div key={t} className={`rounded-2xl border-2 bg-white p-3 ${done[i] ? 'border-emerald-500' : 'border-border'}`}>
            {isClock ? (
              <p className="flex items-center gap-3 font-serif text-2xl font-semibold">
                🕒 <span className="rounded-lg bg-ink px-3 py-1 font-mono text-white">{time}</span>
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <p className="flex-1 text-lg font-semibold text-ink">{t}</p>
                {!/^your own/i.test(t) && (
                  <button type="button" onClick={() => speak(t.replace(/-/g, ', '))} className="rounded-full border border-border px-3 py-1 text-xs">
                    ▶ Hear it
                  </button>
                )}
              </div>
            )}
            {done[i] ? (
              <p className="mt-1 text-sm text-emerald-700">✓ We heard: &ldquo;{done[i]}&rdquo;</p>
            ) : (
              <MicOrType
                say={r.say}
                onAnswer={(text) => {
                  const ok = isClock ? clockWords(time).some((w) => phraseOk(w, text)) : phraseOk(t, text);
                  if (!ok) return r.say(`We heard "${text || '…'}". Try again, slowly and clearly.`, 'bad');
                  const next = { ...done, [i]: text };
                  setDone(next);
                  r.count('phrases_spoken', Object.keys(next).length);
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- sentence-builder
type BuildItem = { words?: string[]; text?: string; options?: string[]; answer: string };
const joinWords = (ws: string[]) => ws.join(' ').replace(/\s+([.?!,])/g, '$1');
function BuilderCore({ items, mode, r }: { items: BuildItem[]; mode?: string; r: Report }) {
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [built, setBuilt] = useState<Record<number, number[]>>({});
  const [round, setRound] = useState(0);
  const record = (i: number, ok: boolean) => {
    const next = { ...results, [i]: ok };
    setResults(next);
    r.count('sentences_correct', Object.values(next).filter(Boolean).length);
  };
  const allDone = Object.keys(results).length === items.length;
  return (
    <div className="space-y-3" key={round}>
      {items.map((it, i) => {
        if (mode === 'fill') {
          return (
            <div key={i} className="rounded-2xl border border-border bg-white p-3">
              <p className="text-lg text-ink">{it.text?.replace('___', results[i] === undefined ? '_____' : `[${it.answer}]`)}</p>
              <div className="mt-2 flex gap-2">
                {(it.options ?? []).map((o) => (
                  <button key={o} type="button" disabled={results[i] !== undefined} onClick={() => record(i, o === it.answer)} className={`rounded-xl border-2 px-4 py-1.5 font-semibold ${results[i] !== undefined && o === it.answer ? 'border-emerald-500 bg-emerald-50' : 'border-border hover:border-gold'}`}>
                    {o}
                  </button>
                ))}
                {results[i] !== undefined && <span className="self-center text-sm">{results[i] ? '✓' : '✗'}</span>}
              </div>
            </div>
          );
        }
        const order = built[i] ?? [];
        const ws = it.words ?? [];
        return (
          <div key={i} className="rounded-2xl border border-border bg-white p-3">
            <div className="flex min-h-11 flex-wrap gap-1.5 rounded-xl bg-card p-2">
              {order.map((w, k) => (
                <button key={k} type="button" disabled={results[i] !== undefined} onClick={() => setBuilt((b) => ({ ...b, [i]: order.filter((_, x) => x !== k) }))} className="rounded-lg bg-gold px-2.5 py-1 font-semibold text-ink">
                  {ws[w]}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ws.map((w, k) =>
                order.includes(k) ? null : (
                  <button key={k} type="button" disabled={results[i] !== undefined} onClick={() => setBuilt((b) => ({ ...b, [i]: [...order, k] }))} className="rounded-lg border-2 border-border bg-white px-2.5 py-1 font-semibold hover:border-gold">
                    {w}
                  </button>
                ),
              )}
              {order.length === ws.length && results[i] === undefined && (
                <button type="button" onClick={() => record(i, joinWords(order.map((k) => ws[k])) === it.answer)} className="ml-auto rounded-lg bg-ink px-3 py-1 text-sm font-semibold text-white">
                  Check
                </button>
              )}
            </div>
            {results[i] !== undefined && <p className="mt-1 text-sm">{results[i] ? '✓ Right!' : `✗ Right answer: ${it.answer}`}</p>}
          </div>
        );
      })}
      {allDone && (
        <button
          type="button"
          onClick={() => {
            setResults({});
            setBuilt({});
            setRound((x) => x + 1);
          }}
          className="rounded-full border-2 border-border px-4 py-2 text-sm font-semibold"
        >
          ↻ Try again
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- word-match
const TREE_POS: Record<string, [number, number]> = {
  grandmother: [1, 0],
  grandfather: [2, 0],
  aunt: [0, 1],
  mother: [1, 1],
  father: [2, 1],
  cousin: [0, 2],
  Keza: [1, 2],
  brother: [2, 2],
};
function MatchCore({ pairs = [], mode, tree, r }: { pairs?: [string, string][]; mode?: string; tree?: { centre: string; people: string[] }; r: Report }) {
  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [rightOrder] = useState(() => [...pairs].map((p) => p[1]).sort((a, b) => (a.length * 7) % 5 - (b.length * 7) % 5 || a.localeCompare(b)));
  if (mode === 'family-tree' && tree) {
    const done = matched;
    return (
      <div>
        <div className="flex flex-wrap gap-2">
          {tree.people.map((p) =>
            done.has(p) ? null : (
              <button key={p} type="button" onClick={() => setLeft(p)} className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${left === p ? 'border-gold bg-gold/20' : 'border-border bg-white'}`}>
                {p}
              </button>
            ),
          )}
        </div>
        <div className="relative mt-3 grid max-w-md grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, cell) => {
            const who = Object.entries(TREE_POS).find(([, [x, y]]) => y * 3 + x === cell)?.[0];
            if (!who) return <div key={cell} />;
            const centre = who === 'Keza';
            return (
              <button
                key={cell}
                type="button"
                disabled={centre || done.has(who)}
                onClick={() => {
                  if (!left) return r.say('First tap a word above, then tap the person.', 'info');
                  if (left !== who) return (r.say(`Not ${left}. Look at where this person is in Keza's family.`, 'bad'), setLeft(null));
                  const next = new Set([...done, who]);
                  setMatched(next);
                  setLeft(null);
                  if (tree.people.every((p) => next.has(p))) r.fact('pairs_matched');
                }}
                className={`flex h-24 flex-col items-center justify-center rounded-2xl border-2 text-xs font-semibold ${centre ? 'border-ink bg-ink text-white' : done.has(who) ? 'border-emerald-500 bg-emerald-50' : 'border-dashed border-border bg-white'}`}
              >
                <span className="text-3xl">{centre ? '👧🏾' : { grandmother: '👵🏾', grandfather: '👴🏾', aunt: '👩🏾', mother: '👩🏾‍🦱', father: '👨🏾', cousin: '🧒🏾', brother: '👦🏾' }[who]}</span>
                {centre ? 'Keza' : done.has(who) ? who : '?'}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink/55">Top: Keza&apos;s grandparents. Middle: her aunt, mother and father. Bottom: her cousin, Keza and her brother.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        {pairs.map(([l]) => (
          <button key={l} type="button" disabled={matched.has(l)} onClick={() => setLeft(l)} className={`block w-full rounded-xl border-2 px-3 py-2 text-left font-semibold ${matched.has(l) ? 'border-emerald-500 bg-emerald-50' : left === l ? 'border-gold bg-gold/20' : 'border-border bg-white'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {rightOrder.map((rt) => {
          const owner = pairs.find((p) => p[1] === rt)![0];
          return (
            <button
              key={rt}
              type="button"
              disabled={matched.has(owner)}
              onClick={() => {
                if (!left) return r.say('Tap a word on the left first.', 'info');
                if (left !== owner) return (r.say('Not a match. Try again.', 'bad'), setLeft(null));
                const next = new Set([...matched, owner]);
                setMatched(next);
                setLeft(null);
                if (next.size === pairs.length) r.fact('pairs_matched');
              }}
              className={`block w-full rounded-xl border-2 px-3 py-2 text-left ${matched.has(owner) ? 'border-emerald-500 bg-emerald-50' : 'border-border bg-white hover:border-gold'}`}
            >
              {rt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- dictation
function DictationCore({ items, r, country }: { items: ListenItem[]; r: Report; country: Country }) {
  const [ok, setOk] = useState<Record<number, boolean>>({});
  const [vals, setVals] = useState<Record<number, string>>({});
  const same = (a: string, b: string) => {
    const f = (x: string) => x.toLowerCase().replace(/\s+/g, '').replace(/\b0(\d)/g, '$1');
    return f(a) === f(b);
  };
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className={`rounded-2xl border-2 bg-white p-3 ${ok[i] ? 'border-emerald-500' : 'border-border'}`}>
          <PlayButton text={localise(it.audio_text ?? '', country)} url={au(it, country)} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (same(vals[i] ?? '', it.answer)) {
                const next = { ...ok, [i]: true };
                setOk(next);
                r.count('dictation_correct', Object.values(next).filter(Boolean).length);
              } else r.say('Not quite. Listen again and check each letter.', 'bad');
            }}
            className="mt-2 flex gap-2"
          >
            <input value={vals[i] ?? ''} disabled={ok[i]} onChange={(e) => setVals((v) => ({ ...v, [i]: e.target.value }))} placeholder="Type what you hear" autoCapitalize="off" className="min-w-0 flex-1 rounded-xl border-2 border-border px-3 py-2 outline-none focus:border-gold" />
            <button type="submit" disabled={ok[i]} className="rounded-xl bg-ink px-4 text-sm font-semibold text-white disabled:opacity-40">
              {ok[i] ? '✓' : 'Check'}
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- writing-box
export function WritingCore({ instructions, min = 10, max = 200, placement, r, minSentences }: { instructions?: string; min?: number; max?: number; placement?: boolean; r: Report; minSentences?: number }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<{ praise?: string; corrections?: string[]; level?: number } | null>(null);
  const n = words(text).length;
  return (
    <div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} placeholder="Write here…" className="w-full rounded-2xl border-2 border-border p-3 outline-none focus:border-gold" />
      <div className="mt-1 flex items-center justify-between text-xs text-ink/60">
        <span className={n < min || n > max ? 'text-red-700' : 'text-emerald-700'}>
          {n} words ({min} to {max})
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (n < min) return r.say(`Write a little more: at least ${min} words.`, 'bad');
            if (n > max) return r.say(`Too long: ${max} words at most.`, 'bad');
            if (minSentences && text.split(/[.!?]+/).filter((s) => s.trim()).length < minSentences) return r.say(`Write at least ${minSentences} sentences.`, 'bad');
            setBusy(true);
            let res: { praise?: string; corrections?: string[]; level?: number };
            try {
              res = await ai({ action: 'writing', placement, task: instructions, message: text });
            } catch {
              res = { praise: 'Thank you! You wrote clear sentences.', corrections: [], level: n > 60 ? 2 : 1 };
            }
            setBusy(false);
            setFb(res);
            if (placement) {
              r.fact('writing_scored');
              savePractice(r.nodeId, 'placement', { writing_level: Math.min(4, Math.max(1, Number(res.level) || 1)) });
            } else r.fact('writing_checked');
          }}
          className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          {busy ? 'Checking…' : 'Submit'}
        </button>
      </div>
      {fb && (
        <div className="mt-3 rounded-2xl bg-gold/10 p-4 text-sm">
          <p className="font-semibold text-ink">👍 {fb.praise}</p>
          {!!fb.corrections?.length && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink/80">
              {fb.corrections.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          )}
          {placement && fb.level && <p className="mt-2 font-semibold">Writing level: {fb.level}</p>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- email (write)
export function EmailWriteCore({ to = 'teacher@example.com', tasks, r }: { to?: string; tasks: MobileTask[]; r: Report }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<{ praise?: string; corrections?: string[] } | null>(null);
  const local = (s: string, b: string) => ({
    subject: s.trim().split(/\s+/).length >= 2,
    greeting: /^(dear|hello|hi|good (morning|afternoon|evening))\b/i.test(b.trim()),
    closing: /(regards|thank you|thanks|best wishes|yours|see you|kind regards|talk soon)[\s\S]*\n?\s*\w+\s*$/i.test(b.trim()),
  });
  const update = (s: string, b: string) => {
    const l = local(s, b);
    for (const k of ['subject', 'greeting', 'closing'] as const) if (l[k]) r.fact(`email_has:${k}`);
    if (l.subject && l.greeting && l.closing) r.fact('email_has:subject,greeting,closing');
    for (const t of tasks.filter((x) => x.check.startsWith('phrase_used:'))) {
      const parts = t.check.slice(12).split('|');
      // "on|at" means a day with on and a time with at; anything else is any of the phrases.
      const ok = parts.join('|') === 'on|at' ? /\bon\s+\w+/i.test(b) && /\bat\s+\d/i.test(b) : parts.some((p) => b.toLowerCase().includes(p.toLowerCase()));
      if (ok) r.fact(t.check);
    }
  };
  const field = 'w-full rounded-lg border-2 border-border px-3 py-2 outline-none focus:border-gold';
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-ink/80 bg-white">
      <div className="bg-ink px-4 py-2 text-sm text-white">New message</div>
      <div className="space-y-2 p-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="w-16 text-ink/60">To</span>
          <input value={to} readOnly className={`${field} bg-card`} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="w-16 text-ink/60">Subject</span>
          <input
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              update(e.target.value, body);
            }}
            className={field}
          />
        </label>
        <textarea
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            update(subject, e.target.value);
          }}
          rows={8}
          placeholder={'Dear …,\n\n…\n\nBest regards,\nYour name'}
          className={field}
        />
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const l = local(subject, body);
            if (!l.subject || !l.greeting || !l.closing) return r.say(!l.subject ? 'Write a clear subject.' : !l.greeting ? 'Start with a greeting, like "Dear Ms Uwase,".' : 'End with a closing and your name, like "Best regards, Eric".', 'bad');
            setBusy(true);
            try {
              setFb(await ai({ action: 'email', message: `Subject: ${subject}\n\n${body}` }));
            } catch {
              setFb({ praise: 'Your email is clear and polite.', corrections: [] });
            }
            setBusy(false);
            r.fact('email_sent');
          }}
          className="rounded-full bg-gold px-6 py-2 font-semibold text-ink"
        >
          {busy ? 'Sending…' : 'Send'}
        </button>
        {fb && (
          <div className="rounded-2xl bg-gold/10 p-3 text-sm">
            <p className="font-semibold">✓ Sent. 👍 {fb.praise}</p>
            {!!fb.corrections?.length && (
              <ul className="mt-1 list-disc pl-5 text-ink/80">
                {fb.corrections.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the practice frame for each type
type AnyBlock = Record<string, unknown> & { sim: string; tasks?: MobileTask[]; instructions?: string; success?: string; mode?: string };
const TITLES: Record<string, string> = {
  'listen-sim': 'Listen',
  'speak-sim': 'Speak',
  'sentence-builder': 'Build sentences',
  'word-match': 'Match',
  dictation: 'Dictation',
  'writing-box': 'Write',
  'email-sim': 'Write an email',
};

export function EnglishPractice({ block, country, nodeId }: { block: AnyBlock; country: Country; nodeId?: string }) {
  const tasks = block.tasks ?? [];
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const runner = useTaskRunner(tasks, facts, counts, () => setFinished(true));
  const r: Report = { fact: (...f) => setFacts((x) => new Set([...x, ...f])), count: (k, n) => setCounts((c) => ({ ...c, [k]: n })), say: runner.say, nodeId };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any;
  let body: React.ReactNode = null;
  if (block.sim === 'listen-sim') body = <ListenCore block={b} country={country} r={r} placement={block.mode === 'placement'} />;
  if (block.sim === 'speak-sim') body = <SpeakCore block={b} country={country} r={r} tasks={tasks} />;
  if (block.sim === 'sentence-builder') body = <BuilderCore items={b.items ?? []} mode={block.mode} r={r} />;
  if (block.sim === 'word-match') body = <MatchCore pairs={b.pairs} mode={block.mode} tree={b.tree} r={r} />;
  if (block.sim === 'dictation') body = <DictationCore items={b.items ?? []} r={r} country={country} />;
  if (block.sim === 'writing-box') body = <WritingCore instructions={block.instructions} min={b.min_words} max={b.max_words} placement={block.mode === 'placement'} r={r} />;
  if (block.sim === 'email-sim') body = <EmailWriteCore to={(b.start as { to?: string } | undefined)?.to} tasks={tasks} r={r} />;
  return (
    <PracticeFrame title={TITLES[block.sim] ?? 'Practice'} instructions={block.instructions} done={finished}>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>{body}</div>
        <SidePanel tasks={tasks} done={runner.done} finished={runner.finished} msg={runner.msg} hint="Use headphones if you can. Every speaking task can be typed instead." />
      </div>
      {finished && block.success && <Toast text={block.success} tone="good" />}
    </PracticeFrame>
  );
}

/** Lesson 19 project: plan (write), a 1-minute video introduction (speak), then an email. */
export function EnglishProject({ block, country, nodeId }: { block: AnyBlock & { steps?: (MobileTask & { uses?: string })[] }; country: Country; nodeId?: string }) {
  const steps = block.steps ?? [];
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [finished, setFinished] = useState(false);
  const runner = useTaskRunner(steps, facts, {}, () => setFinished(true));
  const current = steps[runner.done];
  const r: Report = { fact: (...f) => setFacts((x) => new Set([...x, ...f])), count: () => {}, say: runner.say, nodeId };
  useEffect(() => {
    if (runner.done > 0) savePractice(nodeId, 'project', { done: runner.done, total: steps.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runner.done]);
  const uses = current?.uses;
  return (
    <PracticeFrame title="Your project" instructions={block.instructions} done={finished}>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          {uses === 'writing-box' && <WritingCore instructions="Plan your 1-minute video in 6 sentences: your name, where you live, your family, your work or study, your routine, and one thing you can do." min={30} max={150} minSentences={6} r={r} />}
          {uses === 'speak-sim' && <SpeakCore block={{ mode: 'free' }} country={country} r={r} tasks={steps} />}
          {uses === 'email-sim' && <EmailWriteCore to="studypartner@example.com" tasks={steps} r={r} />}
          {finished && <p className="font-semibold text-emerald-700">✓ All steps done.</p>}
        </div>
        <SidePanel tasks={steps} done={runner.done} finished={runner.finished} msg={runner.msg} hint="Recording: about one minute. If you cannot record, type what you would say." />
      </div>
      {finished && <Toast text={block.success ?? 'Project complete!'} tone="good" />}
    </PracticeFrame>
  );
}

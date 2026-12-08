'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { order, usePageSalt } from '@/lib/learn/shuffle';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}
type Checked = { correct: boolean; correctIndex: number; explanation: string | null };

/**
 * A lesson quiz. The answer key never reaches the browser: each answer is
 * checked on the server (/api/quiz/check), and the whole quiz is graded there
 * too (/api/quiz/complete). 70% or more completes the lesson; otherwise the
 * learner sees their score and can try again.
 */
export function QuizLesson({
  questions,
  nodeId,
  alreadyDone,
  signedIn,
  nextHref,
}: {
  questions: QuizQuestion[];
  nodeId: string;
  alreadyDone: boolean;
  signedIn: boolean;
  nextHref?: string | null;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const salt = usePageSalt(); // options in a shuffled order; answers keep their original position
  const [checked, setChecked] = useState<Record<string, Checked>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ correct: number; total: number; passed: boolean } | null>(null);
  const [error, setError] = useState('');

  const answered = Object.keys(checked).length;
  const allAnswered = questions.length > 0 && answered === questions.length;

  async function choose(q: QuizQuestion, option: number) {
    if (checked[q.id] || busy) return;
    setBusy(q.id);
    setError('');
    setAnswers((a) => ({ ...a, [q.id]: option }));
    try {
      const res = await fetch('/api/quiz/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: q.id, choice: option }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not check that answer.');
      setChecked((c) => ({ ...c, [q.id]: data }));
    } catch (e) {
      setAnswers((a) => {
        const n = { ...a };
        delete n[q.id];
        return n;
      });
      setError(e instanceof Error ? e.message : 'Could not check that answer.');
    } finally {
      setBusy(null);
    }
  }

  async function finish() {
    setBusy('finish');
    setError('');
    try {
      const res = await fetch('/api/quiz/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, answers }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not submit the quiz.');
      setResult(data);
      if (data.passed) router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not submit the quiz.');
    } finally {
      setBusy(null);
    }
  }

  function retry() {
    setAnswers({});
    setChecked({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (questions.length === 0) return <p className="rounded-2xl border border-border bg-white p-6 text-ink/60">This quiz has no questions yet.</p>;

  return (
    <div>
      {alreadyDone && !result && (
        <p className="mb-6 rounded-2xl border border-gold/60 bg-gold/10 px-5 py-4 font-medium text-ink">You have already passed this quiz. Try it again any time to practise.</p>
      )}

      <div className="mb-6 flex items-center gap-3">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-border">
          <span className="block h-full rounded-full bg-gold transition-[width] duration-300" style={{ width: `${(answered / questions.length) * 100}%` }} />
        </span>
        <span className="text-sm font-semibold text-ink/60">
          {answered}/{questions.length} answered
        </span>
      </div>

      <ol className="space-y-5">
        {questions.map((q, i) => {
          const c = checked[q.id];
          return (
            <li key={q.id} className={`rounded-3xl border bg-white p-6 transition-colors ${c ? (c.correct ? 'border-emerald-300' : 'border-red-200') : 'border-border'}`}>
              <p className="flex gap-3 font-semibold text-ink">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-card text-sm">{i + 1}</span>
                <span className="pt-0.5">{q.question}</span>
              </p>
              <div className={`mt-4 grid gap-2 ${salt ? '' : 'invisible'}`}>
                {order(q.options, `${salt}|${q.id}`).map((idx) => {
                  const option = q.options[idx];
                  const chosen = answers[q.id] === idx;
                  const right = c && idx === c.correctIndex;
                  const wrong = c && chosen && !c.correct;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => choose(q, idx)}
                      disabled={Boolean(c) || busy !== null}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-ink transition-colors ${
                        right ? 'border-emerald-400 bg-emerald-50' : wrong ? 'border-red-300 bg-red-50' : chosen ? 'border-gold bg-gold/10' : 'border-border hover:border-gold hover:bg-[#fdf8ee]'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          right ? 'border-emerald-500 bg-emerald-500 text-white' : wrong ? 'border-red-400 bg-red-400 text-white' : 'border-ink/20 text-ink/50'
                        }`}
                      >
                        {right ? '✓' : wrong ? '✕' : String.fromCharCode(65 + idx)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
              {c && (
                <p className={`mt-4 rounded-2xl px-4 py-3 text-sm ${c.correct ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>
                  <b>{c.correct ? 'Correct.' : 'Not quite.'}</b> {c.explanation}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {error && <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      {result ? (
        <div className={`mt-8 rounded-3xl p-8 text-center ${result.passed ? 'bg-ink text-white' : 'border border-border bg-white'}`}>
          <p className={`font-serif text-5xl font-semibold ${result.passed ? 'text-gold' : 'text-ink'}`}>
            {result.correct}/{result.total}
          </p>
          <p className="mt-2 text-lg font-semibold">{result.passed ? 'Passed. This lesson is complete.' : 'Not passed yet. You need 70% to move on.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {result.passed && nextHref && (
              <Link href={nextHref} className="rounded-full bg-gold px-6 py-3 font-semibold text-ink hover:bg-amber hover:text-white">
                Next lesson →
              </Link>
            )}
            {!result.passed && (
              <button type="button" onClick={retry} className="rounded-full bg-ink px-6 py-3 font-semibold text-white">
                Try again
              </button>
            )}
          </div>
        </div>
      ) : (
        allAnswered &&
        (signedIn ? (
          <div className="mt-8 flex justify-center">
            <button type="button" onClick={finish} disabled={busy !== null} className="rounded-full bg-ink px-8 py-3.5 font-semibold text-white disabled:opacity-60">
              {busy === 'finish' ? 'Checking…' : 'Submit quiz'}
            </button>
          </div>
        ) : (
          <p className="mt-8 rounded-2xl border border-border bg-white p-5 text-center text-ink/70">
            <Link href="/login" className="font-semibold text-tan">
              Sign in
            </Link>{' '}
            to save your score and unlock the next lesson.
          </p>
        ))
      )}
    </div>
  );
}

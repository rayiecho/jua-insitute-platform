'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { shuffled, usePageSalt } from '@/lib/learn/shuffle';

type Feedback = { correct: boolean | null; answer: string | null; why: string | null };

/**
 * One question at a time with instant feedback and the reason why. Answers are
 * checked on the server (/api/lesson-quiz); the browser never has the answer key.
 */
export function LessonQuiz({
  nodeId,
  blockIndex,
  questions,
  signedIn,
  alreadyDone,
  nextHref,
  isAssessment,
}: {
  nodeId: string;
  blockIndex: number;
  questions: { q: string; options: string[]; survey?: boolean }[];
  signedIn: boolean;
  alreadyDone: boolean;
  nextHref: string | null;
  isAssessment: boolean;
}) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [choices, setChoices] = useState<(string | null)[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean; completed: boolean; project?: { done: number; need: number } | null; practices?: { done: number; total: number; handIn?: boolean } | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = questions[i];
  // Options are shown in a shuffled order (the written correct answer is usually first); each "Try again" reshuffles.
  const salt = usePageSalt();
  const [attempt, setAttempt] = useState(0);

  // Progress is kept on this device, so a refresh, a closed tab or a power cut
  // continues from the same question instead of starting again.
  const saveKey = `jua-quiz:${nodeId}:${blockIndex}`;
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) ?? 'null');
      if (saved && Array.isArray(saved.choices) && saved.i < questions.length) {
        setI(saved.i);
        setChoices(saved.choices);
        setChoice(saved.choice ?? null);
        setFeedback(saved.feedback ?? null);
      }
    } catch {
      /* nothing saved, or storage blocked: start fresh */
    }
    setRestored(true);
  }, [saveKey, questions.length]);
  useEffect(() => {
    if (!restored) return;
    try {
      if (result) localStorage.removeItem(saveKey);
      else localStorage.setItem(saveKey, JSON.stringify({ i, choices, choice, feedback }));
    } catch {
      /* storage full or blocked: progress just isn't kept */
    }
  }, [restored, saveKey, i, choices, choice, feedback, result]);

  async function call(body: object) {
    const res = await fetch('/api/lesson-quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, blockIndex, ...body }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
    return data;
  }

  async function check() {
    if (choice == null) return;
    setBusy(true);
    setError(null);
    try {
      setFeedback(await call({ mode: 'check', question: i, choice }));
      setChoices((c) => {
        const n = [...c];
        n[i] = choice;
        return n;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    if (i < questions.length - 1) {
      setI(i + 1);
      setChoice(null);
      setFeedback(null);
      return;
    }
    if (!signedIn) {
      setResult({ score: -1, total: -1, passed: false, completed: false });
      return;
    }
    setBusy(true);
    try {
      const r = await call({ mode: 'submit', choices });
      setResult(r);
      if (r.completed) router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setAttempt((n) => n + 1);
    setI(0);
    setChoice(null);
    setFeedback(null);
    setChoices([]);
    setResult(null);
  }

  return (
    <section className="not-prose my-10 rounded-[2rem] border border-border bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">{isAssessment ? 'Questions' : 'Check what you learned'}</p>
        {!result && (
          <div className="flex gap-1.5" aria-label={`Question ${i + 1} of ${questions.length}`}>
            {questions.map((_, k) => (
              <span key={k} className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-gold' : k < i ? 'w-2 bg-amber' : 'w-2 bg-border'}`} />
            ))}
          </div>
        )}
      </div>

      {result ? (
        <div className="mt-6 text-center">
          {result.total === -1 ? (
            <>
              <p className="font-serif text-2xl font-semibold text-ink">Well done for trying!</p>
              <p className="mt-2 text-ink/65">Sign in to save your score and open the next lesson.</p>
              <Link href="/login" className="mt-5 inline-flex rounded-full bg-gold px-6 py-3 font-semibold text-ink">
                Sign in
              </Link>
            </>
          ) : (
            <>
              <p className="font-serif text-4xl font-semibold text-ink">
                {result.score}/{result.total}
              </p>
              <p className="mt-2 text-lg text-ink/75">
                {isAssessment
                  ? 'Thank you! Your answers are saved. They help us see how much you grow.'
                  : result.passed
                    ? result.practices && !alreadyDone
                      ? 'Great work! You passed.'
                      : 'Great work! This lesson is complete.'
                    : 'Almost there. Read the lesson again, then try once more.'}
              </p>
              {/* Once the last practice or hand-in completes the lesson (the page refreshes), this note goes. */}
              {result.practices && !alreadyDone && (
                <p className="mx-auto mt-4 max-w-xl rounded-2xl bg-gold/15 px-4 py-3 text-ink">
                  {result.practices.handIn
                    ? 'One more thing: hand in your work in this lesson (the assignment or capstone above). The lesson completes by itself when it is handed in.'
                    : `One more thing: finish every "Try it yourself" practice in this lesson (${result.practices.done} of ${result.practices.total} done). The lesson completes by itself as soon as the last one is done.`}
                </p>
              )}
              {result.project && (
                <p className="mx-auto mt-4 max-w-xl rounded-2xl bg-gold/15 px-4 py-3 text-ink">
                  One more thing: this lesson is complete once your project has {result.project.need} steps done. You have {result.project.done}. Finish the project on this page (and submit your link); the lesson and your certificate then complete by themselves.
                </p>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {(result.completed || (result.passed && alreadyDone)) && nextHref && (
                  <Link href={nextHref} className="inline-flex rounded-full bg-gold px-6 py-3 font-semibold text-ink hover:bg-amber hover:text-white">
                    Next lesson →
                  </Link>
                )}
                {!result.passed && !isAssessment && (
                  <button type="button" onClick={restart} className="rounded-full bg-ink px-6 py-3 font-semibold text-white">
                    Try again
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <p className="font-serif text-xl font-semibold leading-snug text-ink sm:text-2xl">{q.q}</p>
          <div className={`mt-5 grid gap-3 ${salt ? '' : 'invisible'}`}>
            {(q.survey ? q.options : shuffled(q.options, `${salt}|${attempt}|${q.q}`)).map((o) => {
              const picked = choice === o;
              const isAnswer = feedback?.answer === o;
              const wrongPick = feedback && picked && feedback.correct === false;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={Boolean(feedback) || busy}
                  onClick={() => setChoice(o)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-5 py-4 text-left text-[1.05rem] font-medium transition-colors ${
                    isAnswer ? 'border-emerald-600 bg-emerald-50 text-ink' : wrongPick ? 'border-red-400 bg-red-50 text-ink' : picked ? 'border-gold bg-gold/10 text-ink' : 'border-border bg-white text-ink hover:border-gold/70'
                  }`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${picked || isAnswer ? 'border-ink' : 'border-border'}`}>
                    {(picked || isAnswer) && <span className="h-3 w-3 rounded-full bg-ink" />}
                  </span>
                  {o}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className={`mt-5 rounded-2xl p-4 ${feedback.correct === false ? 'bg-red-50' : 'bg-emerald-50'}`}>
              <p className="font-semibold text-ink">{feedback.correct === null ? 'Thank you!' : feedback.correct ? 'Correct!' : `Not quite. The answer is: ${feedback.answer}`}</p>
              {feedback.why && <p className="mt-1 text-ink/75">{feedback.why}</p>}
            </div>
          )}
          {error && <p className="mt-4 text-sm font-semibold text-red-700">{error}</p>}

          <div className="mt-6 flex justify-end">
            {!feedback ? (
              <button type="button" onClick={check} disabled={choice == null || busy} className="rounded-full bg-gold px-7 py-3 font-semibold text-ink disabled:opacity-40">
                {busy ? 'Checking…' : 'Check my answer'}
              </button>
            ) : (
              <button type="button" onClick={next} disabled={busy} className="rounded-full bg-ink px-7 py-3 font-semibold text-white disabled:opacity-40">
                {i < questions.length - 1 ? 'Next question →' : busy ? 'Saving…' : 'See my score'}
              </button>
            )}
          </div>
          {alreadyDone && <p className="mt-4 text-center text-sm text-ink/55">You have already completed this lesson. You can practise again any time.</p>}
        </div>
      )}
    </section>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { OtpVerifyForm } from '@/components/auth/OtpVerifyForm';
import { order, usePageSalt } from '@/lib/learn/shuffle';

const EDUCATION_LEVELS = ['High school', 'Undergraduate', 'Graduate', 'Working professional', 'Other'];
const COMMITMENT_OPTIONS = ['2–4 hrs/week', '5–7 hrs/week', '8–10 hrs/week', '10+ hrs/week'];

type Course = { id: string; title: string; tagline: string | null; slug: string };
type PlacementQuestion = { id: string; topic: string; question: string; options: string[] };

// Three steps: pick a program -> answer a real diagnostic quiz for it ->
// contact details, then the exact same OTP verification EnrollmentForm
// uses. Submits to the same /api/enroll-application endpoint as the direct
// per-program apply flow, just with an extra `answers` payload that lets
// the server compute a starting week instead of always Week 1 (see
// lib/placement/mapping.ts and lib/auth/provision.ts).
export function AssessmentFlow({ courses }: { courses: Course[] }) {
  const router = useRouter();
  const salt = usePageSalt(); // options in a shuffled order; answers keep their original position
  const [step, setStep] = useState<'program' | 'quiz' | 'details'>('program');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [commitmentHours, setCommitmentHours] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function chooseCourse(course: Course) {
    setSelectedCourse(course);
    setLoadingQuestions(true);
    setError(null);
    try {
      const res = await fetch(`/api/placement/questions?courseId=${course.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to load the placement quiz');
      setQuestions(data.questions ?? []);
      // No questions seeded for this program (e.g. Vibe Coding) — skip
      // straight to contact details, always Week 1 for it.
      setStep(data.questions?.length ? 'quiz' : 'details');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoadingQuestions(false);
    }
  }

  function selectAnswer(questionId: string, index: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: index }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/enroll-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          courseId: selectedCourse.id,
          educationLevel,
          commitmentHours,
          interests: '',
          policyAccepted,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to submit application');

      const supabase = createBrowserSupabaseClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: { data: { first_name: firstName, last_name: lastName } },
      });
      if (otpError) throw otpError;

      setAwaitingCode(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  if (awaitingCode) {
    return <OtpVerifyForm email={email} onVerified={(redirectTo) => router.push(redirectTo || '/dashboard')} />;
  }

  if (step === 'program') {
    return (
      <div className="flex flex-col gap-3">
        {courses.map((course) => (
          <button
            key={course.id}
            type="button"
            onClick={() => chooseCourse(course)}
            disabled={loadingQuestions}
            className="rounded-lg border border-border bg-card p-5 text-left transition-colors hover:border-gold disabled:opacity-50"
          >
            <p className="font-serif text-lg font-semibold text-ink">{course.title}</p>
            {course.tagline && <p className="mt-1 text-sm text-ink/60">{course.tagline}</p>}
          </button>
        ))}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  if (step === 'quiz' && selectedCourse) {
    const allAnswered = questions.every((q) => answers[q.id] !== undefined);
    return (
      <div className="flex flex-col gap-6">
        <p className="text-sm text-ink/60">
          A quick, real skills check for <span className="font-medium text-ink">{selectedCourse.title}</span> —
          answer honestly, this only helps place you at the right starting week.
        </p>
        {questions.map((q, i) => (
          <div key={q.id} className="rounded-lg border border-border bg-card p-4">
            <p className="font-medium text-ink">
              {i + 1}. {q.question}
            </p>
            <div className={`mt-3 flex flex-col gap-2 ${salt ? '' : 'invisible'}`}>
              {order(q.options, `${salt}|${q.id}`).map((index) => ({ option: q.options[index], index })).map(({ option, index }) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => selectAnswer(q.id, index)}
                  className={`rounded border px-3 py-2 text-left text-sm ${
                    answers[q.id] === index
                      ? 'border-gold bg-gold/10 text-ink'
                      : 'border-border text-ink/70 hover:bg-background'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button
          type="button"
          disabled={!allAnswered}
          onClick={() => setStep('details')}
          className="rounded bg-gold px-4 py-3 font-semibold text-ink disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    );
  }

  const canSubmit =
    firstName.trim() && lastName.trim() && email.trim() && educationLevel && commitmentHours && policyAccepted;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <input
          className="rounded border border-border bg-card px-3 py-2 text-ink"
          placeholder="First name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
        />
        <input
          className="rounded border border-border bg-card px-3 py-2 text-ink"
          placeholder="Last name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
        />
      </div>

      <input
        className="rounded border border-border bg-card px-3 py-2 text-ink"
        placeholder="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
          Education level
        </label>
        <select
          className="w-full rounded border border-border bg-card px-3 py-2 text-ink"
          value={educationLevel}
          onChange={(e) => setEducationLevel(e.target.value)}
          required
        >
          <option value="" disabled>
            Select one
          </option>
          {EDUCATION_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
          Weekly time commitment
        </label>
        <select
          className="w-full rounded border border-border bg-card px-3 py-2 text-ink"
          value={commitmentHours}
          onChange={(e) => setCommitmentHours(e.target.value)}
          required
        >
          <option value="" disabled>
            Select one
          </option>
          {COMMITMENT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <label className="flex items-start gap-2 text-xs text-ink/60">
        <input
          type="checkbox"
          checked={policyAccepted}
          onChange={(e) => setPolicyAccepted(e.target.checked)}
          className="mt-0.5"
          required
        />
        <span>
          I agree to the{' '}
          <Link href="/terms" target="_blank" className="font-medium text-tan hover:text-ink">
            Terms of Use
          </Link>{' '}
          and{' '}
          <Link href="/privacy" target="_blank" className="font-medium text-tan hover:text-ink">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={!canSubmit || submitting}
        className="rounded bg-gold px-4 py-3 font-semibold text-ink disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : 'Get my placement & verify email'}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

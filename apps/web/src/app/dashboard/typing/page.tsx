import { portalLearner } from '@/lib/portal/core';
import { TypingCourse, type TypingResult } from '@/components/typing/TypingCourse';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Typing · Jua Institute' };

/** The typing course: required for every learner, ten stages then a 1-minute typing test. */
export default async function TypingPage() {
  const { admin, learner } = await portalLearner('/dashboard/typing');
  const { data, error } = await admin.from('typing_results').select('id, stage, wpm, accuracy, passed').eq('user_id', learner.id).order('created_at');
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold text-ink">Typing</h1>
      <p className="mt-1 mb-6 text-ink/60">Fast, accurate typing saves you time in every lesson, and employers ask for it. Ten short stages, then a 1-minute test.</p>
      <TypingCourse initial={(data ?? []) as TypingResult[]} saveOnline={!error} />
    </>
  );
}

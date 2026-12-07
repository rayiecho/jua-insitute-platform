import Link from 'next/link';
import { redirect } from 'next/navigation';
import { portalLearner } from '@/lib/portal/core';
import { isAdmin } from '@/lib/auth/guards';
import { loadAccess } from '@/lib/access';
import { currentRound, slots } from '@/lib/access/scholarships';
import { T } from '@/content/access-text';
import { ApplyForm } from '@/components/access/AccessActions';

export const dynamic = 'force-dynamic';

/** The Jua Foundation Scholarship application: short, phone-friendly, saved as you go. */
export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { admin, learner, user } = await portalLearner('/dashboard/access');
  const { course } = await searchParams;
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', learner.id).eq('course_id', course ?? '').maybeSingle();
  if (!enr) redirect('/dashboard/access');
  const a = await loadAccess(admin, learner.id, enr.course_id, { staff: isAdmin(user.email) });
  const app = a.application;
  if (app && app.status !== 'draft' && !['withdrawn', 'declined', 'expired'].includes(app.status)) redirect(`/dashboard/access?course=${enr.course_id}`);
  const draft = app?.status === 'draft' ? app : null;
  const round = await currentRound(admin);
  const s = round ? await slots(admin, round) : null;
  const { data: bucket } = await admin.storage.getBucket('scholarship-voice').catch(() => ({ data: null }));
  const { data: voice } = draft ? await admin.from('scholarship_applications').select('voice_path').eq('id', draft.id).maybeSingle() : { data: null };
  const initial = (draft?.answers as Record<string, unknown>) ?? { name: [learner.first_name, learner.last_name].filter(Boolean).join(' '), email: learner.email };

  return (
    <div className="max-w-2xl">
      <Link href={`/dashboard/access?course=${enr.course_id}`} className="text-sm font-semibold text-tan hover:text-ink">
        ← My course access
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">{T.form.title}</h1>
      <p className="mt-1 text-ink/70">
        For <b>{a.course.title}</b>
        {round ? ` · ${round.name}` : ''}
      </p>
      <p className="mt-3 rounded-2xl bg-card px-4 py-3 text-sm text-ink/75">{T.form.intro}</p>
      {a.status === 'free_only' && <p className="mt-3 text-sm font-semibold text-ink">{T.applyWindow(a.freeDaysLeft)}</p>}
      <div className="mt-8">
        <ApplyForm
          courseId={enr.course_id}
          courseTitle={a.course.title}
          initial={initial as never}
          tier={(draft?.tier_requested as 'full' | 'p80' | 'p50' | null) ?? null}
          fullLeft={!s || s.full.left > 0}
          partialLeft={!s || s.partial.left > 0}
          voiceReady={!!bucket}
          hasVoice={!!voice?.voice_path}
        />
      </div>
    </div>
  );
}

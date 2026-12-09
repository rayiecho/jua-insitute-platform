import { NotesTimeline } from '@/components/portal/NotesTimeline';
import { LEARNER_LIVE_TABS, SectionTabs } from '@/components/portal/SectionTabs';
import { learnerNotes } from '@/lib/notes';
import { portalLearner } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';

/** Notes from the learner's classes, AI tutor sessions and office hours, to revise from. */
export default async function NotesPage() {
  const { admin, learner } = await portalLearner('/dashboard/notes');
  const n = await learnerNotes(admin, learner.id);
  return (
    <div className="max-w-4xl">
      <SectionTabs tabs={LEARNER_LIVE_TABS} />
      <h1 className="font-serif text-3xl font-semibold text-ink">My notes</h1>
      <p className="mt-1 mb-6 text-ink/60">
        Notes from your weekly class, your AI tutor sessions and your office hours. Your facilitators and the AI tutor read the same notes, so each one carries on where the last stopped. Missed a
        class? Its notes are here too.
      </p>
      <NotesTimeline {...n} empty="No notes yet. They appear here after your first class, AI tutor session or office hour." />
    </div>
  );
}

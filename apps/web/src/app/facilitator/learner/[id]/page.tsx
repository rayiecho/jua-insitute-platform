import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { NotesTimeline } from '@/components/portal/NotesTimeline';
import { learnerNotes, notesViewer } from '@/lib/notes';
import { fullName } from '@/lib/portal/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: "Learner's notes · Jua Institute", robots: { index: false } };

/** Facilitators: what a learner covered in class, with the AI tutor and in office hours, before meeting them. */
export default async function LearnerNotes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await notesViewer();
  if (!v) redirect(`/login?next=/facilitator/learner/${id}`);
  if (!v.staff || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: who } = await v.admin.from('platform_users').select('first_name, last_name').eq('id', id).maybeSingle();
  if (!who) notFound();
  const n = await learnerNotes(v.admin, id, 20);
  return (
    <div className="min-h-screen bg-[#f6f2ea]">
      <header className="flex items-center gap-4 bg-ink px-5 py-4 sm:px-10">
        <Logo light />
        <Link href="/facilitator" className="ml-auto text-sm font-semibold text-gold">
          ← My page
        </Link>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-10">
        <h1 className="font-serif text-3xl font-semibold text-ink">{fullName(who) || 'Learner'}: notes</h1>
        <p className="mt-1 mb-6 text-ink/65">Read the latest before you meet: what the AI tutor covered, where they struggled, and what was agreed in class and office hours.</p>
        <NotesTimeline {...n} empty="No notes for this learner yet." />
      </main>
    </div>
  );
}

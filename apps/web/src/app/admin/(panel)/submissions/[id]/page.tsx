import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/ui';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ProjectState } from '@/lib/learn/project';
import { ProjectFiles } from './ProjectFiles';

export const dynamic = 'force-dynamic';

/** A learner's project files, read only, with the page they make. */
export default async function SubmissionCodePage({ params }: { params: Promise<{ id: string }> }) {
  await assertAdminPage('learning');
  const { id } = await params;
  const { data } = await createAdminClient().from('student_assignments_progress').select('current_code_state, learner:platform_users(first_name, last_name, email), assignment:course_assignments(title)').eq('id', id).maybeSingle();
  if (!data) notFound();
  let state: ProjectState | null = null;
  try {
    state = JSON.parse(data.current_code_state ?? 'null');
  } catch {
    state = null;
  }
  const learner = Array.isArray(data.learner) ? data.learner[0] : data.learner;
  const title = (Array.isArray(data.assignment) ? data.assignment[0] : data.assignment)?.title ?? 'Project';
  const who = learner ? `${learner.first_name} ${learner.last_name}`.trim() || learner.email : 'Learner';
  return (
    <div className="w-full max-w-7xl space-y-4">
      <Link href="/admin/submissions" className="text-sm font-semibold text-tan">
        ← Submissions
      </Link>
      <PageHeader title={`${title}: ${who}`} description={state?.url ? `Published at ${state.url}` : state?.simulator ? 'Published in the simulator.' : 'Not published yet.'} />
      {state?.files ? <ProjectFiles title={who} files={state.files} /> : <p className="text-ink/60">No files were saved with this project.</p>}
    </div>
  );
}

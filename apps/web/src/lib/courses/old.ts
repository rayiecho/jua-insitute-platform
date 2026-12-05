import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Old programs: courses switched off (status hidden) that have no hub lessons (lessons loaded
 * from content/courses). They are left out of admin lists and learners' pages; their data is
 * kept. A new course being prepared is also hidden, but it has hub lessons, so it still shows
 * where staff prepare it (Lessons, Videos).
 */
export async function oldProgramIds(admin: SupabaseClient): Promise<Set<string>> {
  const [{ data: hidden }, { data: hub }] = await Promise.all([
    admin.from('courses').select('id').eq('status', 'hidden'),
    admin.from('curriculum_nodes').select('course_id').not('external_id', 'is', null),
  ]);
  const withHub = new Set((hub ?? []).map((n) => n.course_id));
  return new Set((hidden ?? []).map((c) => c.id).filter((id) => !withHub.has(id)));
}

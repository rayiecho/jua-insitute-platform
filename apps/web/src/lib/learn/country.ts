import { createAdminClient } from '@/lib/supabase/admin';

export type Country = 'KE' | 'RW';

/**
 * The learner's country for mobile money examples (M-Pesa/KSh or MoMo/RWF), from the first
 * question of the course's starting test ("Which country do you use mobile money in?").
 * Kenya when unknown.
 */
export async function learnerCountry(userId: string | null, courseId: string | null): Promise<Country> {
  if (!userId || !courseId) return 'KE';
  const admin = createAdminClient();
  const { data: start } = await admin.from('curriculum_nodes').select('id').eq('course_id', courseId).like('external_id', '%-w00-start').maybeSingle();
  if (!start) return 'KE';
  const { data: attempts } = await admin.from('lesson_quiz_attempts').select('answers').eq('user_id', userId).eq('node_id', start.id).order('created_at', { ascending: false }).limit(1);
  const answers = (attempts?.[0]?.answers ?? []) as { q: string; chosen: string | null }[];
  const q = answers.find((a) => /country/i.test(a.q));
  return q?.chosen === 'Rwanda' ? 'RW' : 'KE';
}

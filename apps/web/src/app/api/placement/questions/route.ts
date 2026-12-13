import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

// Serves the placement quiz for a chosen program. Deliberately never
// includes correct_index — unlike the existing quiz_questions/QuizLesson
// pattern, which ships the answer key straight to the client, a placement
// quiz result determines real enrollment placement and must be graded
// server-side only (see /api/enroll-application).
export async function GET(request: Request) {
  if (await rateLimited(request, 'placement', 60, 60000)) return NextResponse.json({ error: 'Too many requests. Please wait a moment and try again.' }, { status: 429 });
  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get('courseId');

  if (!courseId) {
    return NextResponse.json({ error: 'courseId is required' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('placement_questions')
    .select('id, topic, question, options')
    .eq('course_id', courseId)
    .order('sequence_order', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ questions: data ?? [] });
}

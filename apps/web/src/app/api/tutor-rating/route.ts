import { NextResponse } from 'next/server';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

/** A learner's rating after a class or AI tutor session (1-5 stars, what was confusing). 1-2 stars raise a flag for review. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (await rateLimited(request, 'tutor-rating', 10, 10 * 60_000)) return NextResponse.json({ error: 'Too many ratings.' }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as { room?: string; stars?: number; confusing?: string; courseId?: string };
  const stars = Math.round(Number(b.stars));
  if (!(stars >= 1 && stars <= 5)) return NextResponse.json({ error: 'Choose 1 to 5 stars.' }, { status: 400 });
  const room = String(b.room ?? '').slice(0, 120);
  const admin = createAdminClient();
  // The programme: from the class session for a class room, else the course the session was about.
  let courseId = String(b.courseId ?? '');
  const cls = /^class-([0-9a-f-]{36})$/.exec(room)?.[1];
  if (cls) courseId = ((await admin.from('class_sessions').select('course_id').eq('id', cls).maybeSingle()).data?.course_id as string | undefined) ?? courseId;
  const slug = courseId ? ((await admin.from('courses').select('slug').eq('id', courseId).maybeSingle()).data?.slug as string | undefined) : undefined;
  if (!slug) return NextResponse.json({ ok: true }); // nothing to attach it to
  const confusing = String(b.confusing ?? '').trim().slice(0, 1000) || null;
  await admin.from('tutor_ratings').insert({ programme_slug: slug, user_id: user.id, session_ref: room, kind: cls ? 'class' : 'one_to_one', stars, confusing });
  if (stars <= 2) await admin.from('tutor_flags').insert({ programme_slug: slug, kind: 'low_rating', user_id: user.id, session_ref: room, question: confusing, detail: `${stars} star${stars === 1 ? '' : 's'} after ${cls ? 'a class' : 'an AI tutor session'}` });
  return NextResponse.json({ ok: true });
}

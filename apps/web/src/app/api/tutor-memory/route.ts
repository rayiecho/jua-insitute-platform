import { NextResponse } from 'next/server';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

/** A learner clears what an AI tutor remembers about them (one programme, or all). Their own data only. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (await rateLimited(request, 'tutor-memory', 10, 10 * 60_000)) return NextResponse.json({ error: 'Too many requests. Try again in a few minutes.' }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as { slug?: string };
  const slug = String(b.slug ?? '').slice(0, 80);
  let q = createAdminClient().from('tutor_learner_memory').delete().eq('user_id', user.id);
  if (slug && slug !== 'all') q = q.eq('programme_slug', slug);
  const { error } = await q;
  if (error) return NextResponse.json({ error: 'That did not work. Try again.' }, { status: 500 });
  return NextResponse.json({ ok: true, message: slug && slug !== 'all' ? 'Cleared. That tutor starts fresh with you.' : 'Cleared. Your AI tutors start fresh with you.' });
}

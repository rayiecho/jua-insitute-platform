import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { parseAudience, resolveAudience } from '@/lib/email/audience';

/** How many people a message would reach, before sending. */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('communications');
  if (denied) return denied;
  const audience = parseAudience((await request.json().catch(() => ({}))).audience);
  if (!audience) return NextResponse.json({ error: 'Choose who it goes to.' }, { status: 400 });
  try {
    const people = await resolveAudience(createAdminClient(), audience, user.email ?? '');
    return NextResponse.json({ count: people.length, sample: people.slice(0, 5).map((p) => p.email) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

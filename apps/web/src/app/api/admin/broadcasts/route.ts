import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';
import { parseAudience, resolveAudience } from '@/lib/email/audience';
import { emailConfigured } from '@/lib/email/send';

/** Start a message to many people: saves it and its recipient list; sending happens in batches (./[id]/send). */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('communications');
  if (denied) return denied;
  if (!emailConfigured()) return NextResponse.json({ error: 'Email sending is not set up yet (AWS SES keys are missing).' }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { audience?: unknown; audienceLabel?: string; subject?: string; text?: string };
  const audience = parseAudience(body.audience);
  const subject = body.subject?.trim();
  const text = body.text?.trim();
  if (!audience) return NextResponse.json({ error: 'Choose who it goes to.' }, { status: 400 });
  if (!subject || !text) return NextResponse.json({ error: 'Write a subject and a message.' }, { status: 400 });

  const admin = createAdminClient();
  const people = await resolveAudience(admin, audience, user.email ?? '').catch((e: Error) => e);
  if (people instanceof Error) return NextResponse.json({ error: people.message }, { status: 500 });
  if (!people.length) return NextResponse.json({ error: 'Nobody matches that choice yet.' }, { status: 400 });

  const { data: b, error } = await admin
    .from('email_broadcasts')
    .insert({ subject, body: text, audience, audience_label: body.audienceLabel?.slice(0, 200) || audience.kind, total: people.length, created_by: user.email })
    .select('id')
    .single();
  if (error || !b) return NextResponse.json({ error: error?.message ?? 'Could not save the message.' }, { status: 500 });
  for (let i = 0; i < people.length; i += 500) {
    const { error: e } = await admin.from('email_broadcast_recipients').insert(people.slice(i, i + 500).map((p) => ({ broadcast_id: b.id, email: p.email, first_name: p.first_name })));
    if (e) return NextResponse.json({ error: e.message }, { status: 500 });
  }
  return NextResponse.json({ id: b.id, total: people.length });
}

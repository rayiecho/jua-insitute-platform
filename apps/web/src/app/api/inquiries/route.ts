import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

// Public website forms (Get involved, Hub request, Contact). Validated here,
// stored in `inquiries`, read on /admin/inquiries. No login needed.
const KINDS = new Set(['get_involved', 'hub_request', 'contact']);
const TOPICS = new Set(['partner', 'sponsor', 'volunteer', 'company', 'other']);

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(request: Request) {
  if (await rateLimited(request, 'inquiries', 5, 600000)) return NextResponse.json({ error: 'Too many requests. Please wait a moment and try again.' }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = clean(body.kind, 20);
  if (!KINDS.has(kind)) return NextResponse.json({ error: 'Unknown form.' }, { status: 400 });

  // Bots fill every field; people never see this one.
  if (clean(body.website, 200)) return NextResponse.json({ ok: true });

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const message = clean(body.message, 4000);
  const topic = clean(body.topic, 20);

  if (!name) return NextResponse.json({ error: 'Please tell us your name.' }, { status: 400 });
  if (!email && !phone) return NextResponse.json({ error: 'Please give an email or a phone number so we can reply.' }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'That email address does not look right.' }, { status: 400 });
  if (kind === 'get_involved' && !TOPICS.has(topic)) return NextResponse.json({ error: 'Please choose how you want to help.' }, { status: 400 });
  if (kind === 'hub_request' && !clean(body.village, 120)) return NextResponse.json({ error: 'Please tell us the village.' }, { status: 400 });
  if (kind === 'contact' && !message) return NextResponse.json({ error: 'Please write a message.' }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.from('inquiries').insert({
    kind,
    topic: kind === 'get_involved' ? topic : null,
    name,
    organisation: clean(body.organisation, 160) || null,
    email: email || null,
    phone: phone || null,
    country: clean(body.country, 80) || null,
    village: clean(body.village, 120) || null,
    county: clean(body.county, 80) || null,
    message: message || null,
  });

  if (error) {
    console.error('inquiry insert failed', error.message);
    return NextResponse.json({ error: 'We could not send this right now. Please try again in a moment.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

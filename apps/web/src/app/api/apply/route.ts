import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimited } from '@/lib/auth/guards';
import { ENGAGEMENTS, FACILITATOR_PROGRAMMES, HIRING, ROLES, hiringOpen } from '@/content/roles';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Applications to join the team. Public; read by staff in admin → Team applications. */
export async function POST(request: Request) {
  if (await rateLimited(request, 'apply', 5, 10 * 60_000)) return NextResponse.json({ error: 'Too many applications. Please wait a few minutes.' }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  // Bots fill every field; people never see this one.
  if (text(b.website, 100)) return NextResponse.json({ ok: true });
  const row = {
    role: text(b.role, 40),
    mode: ['online', 'physical', 'either'].includes(String(b.mode)) ? String(b.mode) : 'either',
    name: text(b.name, 120),
    email: text(b.email, 200).toLowerCase(),
    phone: text(b.phone, 40) || null,
    location: text(b.location, 120) || null,
    experience: text(b.experience, 2000),
    motivation: text(b.motivation, 2000),
    availability: [ENGAGEMENTS.find((e) => e.v === b.engagement)?.l, text(b.interview, 60) && `Interview: ${text(b.interview, 60)}`, text(b.availability, 240)].filter(Boolean).join(' · ') || null,
    link: /^https?:\/\//.test(text(b.link, 300)) ? text(b.link, 300) : null,
  };
  const hiring = HIRING.roles.some((r) => r.key === row.role);
  // Facilitators: the programmes they can coach, proof they have done the skill, and a teaching demo.
  if (row.role === 'facilitator') {
    const coach = FACILITATOR_PROGRAMMES.filter((p) => b[`coach.${p.key}`] === 'on' || b[`coach.${p.key}`] === true);
    const proof = text(b.proof, 3000);
    const demo = text(b.demo, 300);
    if (!coach.length) return NextResponse.json({ error: 'Choose the programmes you can coach.' }, { status: 400 });
    if (proof.length < 20) return NextResponse.json({ error: 'Add your proof for each programme you chose: what you did, with links or numbers.' }, { status: 400 });
    if (!/^https?:\/\/\S+$/.test(demo)) return NextResponse.json({ error: 'Add the link to your 3-minute teaching demo (video or voice note), starting with https://' }, { status: 400 });
    row.experience = `${row.experience}

Programmes I can coach: ${coach.map((p) => p.programme).join(', ')}

Proof:
${proof}

Teaching demo: ${demo}`;
  }
  if (hiring && !ENGAGEMENTS.some((e) => e.v === b.engagement)) return NextResponse.json({ error: 'Please choose paid, volunteer or internship.' }, { status: 400 });
  if (hiring && !hiringOpen()) return NextResponse.json({ error: `Applications for this role closed on ${HIRING.closesLabel}. Thank you for your interest.` }, { status: 400 });
  if (!hiring && !ROLES.some((r) => r.key === row.role)) return NextResponse.json({ error: 'Please choose what you want to do.' }, { status: 400 });
  if (!row.name || !row.experience || !row.motivation) return NextResponse.json({ error: 'Please fill in your name, experience and reason.' }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return NextResponse.json({ error: 'That email address does not look right.' }, { status: 400 });
  // One application per person per role: a second one (or a double click) is refused kindly.
  const admin = createAdminClient();
  const { data: earlier } = await admin.from('staff_applications').select('created_at').eq('email', row.email).eq('role', row.role).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (earlier) {
    const on = new Date(earlier.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' });
    return NextResponse.json({ error: `You already applied for this role on ${on}, so there is no need to apply again. We will write to you by email. If something has changed, reply to our email or write to info@juainstitute.tech.` }, { status: 409 });
  }
  const { error } = await admin.from('staff_applications').insert(row);
  if (error) {
    console.error('staff application failed', error.message);
    return NextResponse.json({ error: 'We could not send this right now. Please try again later.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, message: 'Thank you! Your application is with us. We will write to you by email.' });
}

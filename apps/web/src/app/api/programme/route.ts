import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimited } from '@/lib/auth/guards';
import { tryEmail } from '@/lib/portal/core';
import { COHORT, QUICK, SITUATIONS, isTier, programmeOpen, quickComplete, suggestTier, tierOf, type Quick } from '@/content/programme';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const words = (s: string) => (s.match(/\S+/g) ?? []).length;
const VOICE = new RegExp(`^programme/${COHORT.key}/[0-9a-f-]{36}\\.webm$`);

/** Applications to the Jua Programme, from the public page /programme. Read by staff in Admin → Programme applications. */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (!programmeOpen()) return bad(`Applications for ${COHORT.name} closed on ${COHORT.closesLabel}.`);

  if (b.action === 'voice_url') {
    if (rateLimited(request, 'programme-voice', 6, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
    const path = `programme/${COHORT.key}/${crypto.randomUUID()}.webm`;
    const { data, error } = await createAdminClient().storage.from('scholarship-voice').createSignedUploadUrl(path);
    if (error || !data) return bad('Voice notes are not available just now. Please write your answer instead.', 503);
    return NextResponse.json({ ok: true, url: data.signedUrl, path });
  }

  if (b.action !== 'submit') return bad('Unknown action.');
  if (rateLimited(request, 'programme', 5, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  // Bots fill every field; people never see this one.
  if (text(b.website, 100)) return NextResponse.json({ ok: true, message: 'Thank you.' });

  const quick: Quick = {};
  const given = (b.quick ?? {}) as Record<string, unknown>;
  for (const x of QUICK) quick[x.key] = text(given[x.key], 30);
  if (!quickComplete(quick)) return bad('Please answer the 4 quick questions first.');

  const row = {
    cohort: COHORT.key,
    name: text(b.name, 120),
    email: text(b.email, 200).toLowerCase(),
    phone: text(b.phone, 40) || null,
    age: Math.round(Number(b.age)) || null,
    location: text(b.location, 120) || null,
    situation: SITUATIONS.includes(text(b.situation, 60)) ? text(b.situation, 60) : null,
    quick,
    suggested: suggestTier(quick),
    requested: isTier(b.requested) ? b.requested : suggestTier(quick),
    pay_plan: b.requested === 'self' ? (b.pay_plan === 'two' ? 'two' : 'full') : null,
    mission: text(b.mission, 5000),
    commitment: text(b.commitment, 3000),
    voice_path: VOICE.test(text(b.voice_path, 200)) ? text(b.voice_path, 200) : null,
  };

  if (!row.name || !row.phone) return bad('Please give your full name and a phone or WhatsApp number.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return bad('That email address does not look right.');
  if (!row.age || row.age < 13 || row.age > 60) return bad('Please give your age.');
  if (!row.voice_path && words(row.mission) < 60) return bad(`Please write at least 60 words about your mission (you have ${words(row.mission)}), or record a voice note.`);
  if (words(row.commitment) < 25) return bad(`Please write at least 25 words about how you will keep your commitment (you have ${words(row.commitment)}).`);
  if (b.agree !== true && b.agree !== 'on') return bad('Please read and accept the rules.');

  const admin = createAdminClient();
  const { error } = await admin.from('programme_applications').insert(row);
  if (error?.code === '23505') {
    // One application per person: the repeat is counted on the first one, for staff to see.
    const { data: first } = await admin.from('programme_applications').select('id, repeat_attempts').eq('cohort', COHORT.key).eq('email', row.email).maybeSingle();
    if (first) await admin.from('programme_applications').update({ repeat_attempts: (first.repeat_attempts ?? 0) + 1, updated_at: new Date().toISOString() }).eq('id', first.id);
    return bad(`You have already applied to ${COHORT.name} with this email. Only one application per person is allowed, and repeated applications lead to disqualification. To change something, write to info@juainstitute.tech.`, 409);
  }
  if (error) {
    console.error('programme application failed', error.message);
    return bad('We could not send your application right now. Please try again in a few minutes.', 500);
  }

  const first = row.name.split(/\s+/)[0];
  const tier = tierOf(row.requested)!;
  const self = row.requested === 'self';
  const next = self
    ? `Next step: pay to confirm your place. Create your Jua account with this email at https://juainstitute.tech/login?next=/dashboard/access and pay ${row.pay_plan === 'two' ? 'US$25 now and US$25 by week 6' : 'US$50'} by M-Pesa or MTN MoMo from Access & scholarships. Your admission letter is ready as soon as your payment is confirmed.`
    : `What happens next: a person at Jua reads your application. You will get a decision by email within 24 to 72 hours, and we will tell you if there is any delay. Shortlisted applicants may be asked to talk about their essay in a short call.`;
  await tryEmail(
    row.email,
    `Your Jua Programme application (${COHORT.name})`,
    `Hello ${first},\n\nThank you for applying to the Jua Programme, ${COHORT.name}. We have your application.\n\nYou asked for: ${tier.short}.\nRemember: the suggested option is not your final award. Final awards depend on your full application and the places available.\n\n${next}\n\nKey dates: orientation runs ${COHORT.orientationLabel}, and the programme starts on ${COHORT.startsLabel}.\n\nOne application per person: please do not apply again. If something in your application needs changing, reply to this email.\n\nThe Jua Institute team`,
  );
  return NextResponse.json({ ok: true, self, message: self ? 'Your application is in. Next, pay to confirm your place.' : 'Your application is in. Expect a decision by email within 24 to 72 hours.' });
}

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimited } from '@/lib/auth/guards';
import { paystackReady, startPayment, verifyPayment } from '@/lib/paystack';
import { accessSettings } from '@/lib/access';
import {
  AGREEMENTS, ATTEND, COHORT, EDUCATION, HEARD, HOURS, OCCUPATIONS, SCREEN, SKILLS, SUGGESTIONS, VOICE_MAX_S, VOICE_MIN_S,
  ageOn, guidanceLink, programmeOpen, screen, screenComplete, words, type Screen,
} from '@/content/programme';
import { sendEmail } from '@/lib/email/send';
import { admit, conditionsText, confirmPayment, dueOf, loadApp, mail, offerUrl, placesUsed, programmeSettings, reportPayment, send, type ProgrammeApp } from '@/lib/programme';

/** Jua's LinkedIn page and community channel, for the "application received" email. */
const followLinks = async (admin: Parameters<typeof programmeSettings>[0]) => {
  const c = await programmeSettings(admin);
  return { linkedin: c.linkedin_url, channel: c.community_channel_url, hq: c.hq_group_url };
};
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const digits = (p: string) => p.replace(/\D/g, '').slice(-9);
const VOICE = new RegExp(`^programme/${COHORT.key}/[0-9a-f-]{36}\\.webm$`);
const GUARDIAN = new RegExp(`^programme/${COHORT.key}/guardian/[0-9a-f-]{36}-\\d+\\.(jpg|png|pdf|webp)$`);
const pick = (v: unknown, list: readonly { v: string }[]) => (list.some((x) => x.v === v) ? String(v) : null);
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' });

const sha = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), (x) => x.toString(16).padStart(2, '0')).join('');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Admin = ReturnType<typeof createAdminClient>;

/** What a returning applicant gets back: everything saved so far, and the step to continue from. */
function draftOf(a: ProgrammeApp & Record<string, unknown>) {
  return {
    token: a.token,
    step: Number(a.draft_step) || 1,
    name: a.name ?? '',
    email: a.email,
    phone: a.phone ?? '',
    dob: a.dob ?? '',
    country: (a.country as string) ?? '',
    district: (a.district as string) ?? '',
    village: (a.village as string) ?? '',
    occupation: (a.occupation as string) ?? '',
    education: a.education ?? '',
    computer_skills: a.computer_skills ?? '',
    attend: a.attend ?? '',
    programmes: a.programmes ?? [],
    group_joined: !!a.group_joined_at,
    funding: (a.funding as string) ?? '',
    pay_plan: a.pay_plan ?? 'full',
    refer_ack: !!(a.agreements as Record<string, unknown> | null)?.refer_ack,
    suggestion: a.funding === 'aid' && a.suggested && a.suggested !== 'self' ? { suggestion: a.suggested, ...SUGGESTIONS[a.suggested as keyof typeof SUGGESTIONS] } : null,
  };
}

async function draftBy(admin: Admin, token: unknown) {
  const t = text(token, 40);
  if (!/^[0-9a-f-]{36}$/.test(t)) return null;
  const a = await loadApp(admin, { token: t });
  return a && a.status === 'draft' ? (a as ProgrammeApp & Record<string, unknown>) : null;
}

/** The Jua Programme application (public, on /apply), saved step by step, and the applicant's own offer page (/apply/offer/<token>). */
const err = (error: string) => ({ error });
/** Step 1's answers, checked: the row to save, or what to fix. */
function detailsRow(b: Record<string, unknown>): { row: Record<string, unknown> } | { error: string } {
  const name = text(b.name, 120);
  const phone = text(b.phone, 40);
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(text(b.dob, 10)) ? text(b.dob, 10) : '';
  const age = dob ? ageOn(dob) : null;
  const occ = pick(b.occupation, OCCUPATIONS);
  const other = text(b.occupation_other, 60);
  const skills = pick(b.computer_skills, SKILLS);
  const attend = pick(b.attend, ATTEND);
  const education = EDUCATION.includes(text(b.education, 60)) ? text(b.education, 60) : null;
  if (!name || name.split(/\s+/).length < 2) return err('Please give your full name, as on your ID.');
  if (!/^\+\d{9,15}$/.test(phone.replace(/[\s-]/g, ''))) return err('Please give your WhatsApp number with the country code, for example +254 712 345 678.');
  if (phone.replace(/[\s-]/g, '') !== text(b.phone2, 40).replace(/[\s-]/g, '')) return err('The two WhatsApp numbers are not the same.');
  if (age == null || age < 5 || age > 100) return err('Please give your date of birth.');
  if (!text(b.country, 60) || !text(b.district, 80) || !text(b.village, 80)) return err('Please give your country, county or district, and village or town.');
  if (!occ || (occ === 'other' && !other)) return err('Please tell us your occupation.');
  if (!education || !skills || !attend) return err('Please answer every question.');
  return {
    row: {
      name, phone: phone.replace(/[\s-]/g, ''), dob, age, country: text(b.country, 60), district: text(b.district, 80), village: text(b.village, 80),
      location: [text(b.village, 80), text(b.district, 80), text(b.country, 60)].join(', '),
      occupation: occ === 'other' ? `other:${other}` : occ, education, computer_skills: skills, attend,
    },
  };
}

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();

  // ---------------------------------------------------------------- the offer page (by private token)
  if (typeof b.token === 'string' && typeof b.action === 'string' && ['guardian_url', 'conditions', 'accept', 'pay', 'card', 'card_check'].includes(b.action)) return offer(request, b, admin);

  if (!programmeOpen()) return bad(`Applications for ${COHORT.name} closed on ${COHORT.closesLabel}.`);
  const cfg = await programmeSettings(admin);

  // ---------------------------------------------------------------- step 1: email (typed twice) and details
  // A new applicant starts straight away: no code. An email that already has a saved application
  // needs the 6-digit code to continue (so nobody else can open it by typing that email).
  if (b.action === 'start') {
    if (await rateLimited(request, 'programme-start', 8, 15 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
    const email = text(b.email, 200).toLowerCase();
    if (!EMAIL.test(email)) return bad('That email address does not look right. Check it and type it again.');
    if (email !== text(b.email2, 200).toLowerCase()) return bad('The two email addresses are not the same. Type the same email in both boxes.');
    const { data: existing } = await admin.from('programme_applications').select('id, status, repeat_attempts').eq('cohort', COHORT.key).eq('email', email).maybeSingle();
    if (existing && existing.status !== 'draft') {
      await admin.from('programme_applications').update({ repeat_attempts: (existing.repeat_attempts ?? 0) + 1, updated_at: new Date().toISOString() }).eq('id', existing.id);
      return bad(`An application to ${COHORT.name} with this email has already been sent. One application per person: repeated applications lead to automatic disqualification. To change something, write to info@juainstitute.tech.`, 409);
    }
    if (existing) return NextResponse.json({ ok: false, need_code: true, error: 'You already started an application with this email. To keep it private, ask for a 6-digit code below and you will carry on where you stopped.' });
    const d = detailsRow(b);
    if ('error' in d) return bad(d.error);
    const { data: a, error } = await admin.from('programme_applications').insert({ cohort: COHORT.key, email, status: 'draft', draft_step: 2, ...d.row }).select('*').single();
    if (error || !a) return bad('We could not start your application just now. Please try again in a few minutes.', 500);
    return NextResponse.json({ ok: true, step: 2, draft: draftOf(a as ProgrammeApp & Record<string, unknown>) });
  }

  // ---------------------------------------------------------------- returning: confirm the email with a 6-digit code
  if (b.action === 'send_code') {
    if (await rateLimited(request, 'programme-code', 6, 15 * 60_000)) return bad('Too many codes. Please wait a few minutes.', 429);
    const email = text(b.email, 200).toLowerCase();
    if (!EMAIL.test(email)) return bad('That email address does not look right.');
    const { data: existing } = await admin.from('programme_applications').select('id, status, repeat_attempts').eq('cohort', COHORT.key).eq('email', email).maybeSingle();
    if (existing && existing.status !== 'draft') {
      await admin.from('programme_applications').update({ repeat_attempts: (existing.repeat_attempts ?? 0) + 1, updated_at: new Date().toISOString() }).eq('id', existing.id);
      return bad(`An application to ${COHORT.name} with this email has already been sent. One application per person: repeated applications lead to automatic disqualification. To change something, write to info@juainstitute.tech.`, 409);
    }
    const { data: row } = await admin.from('programme_email_codes').select('sent_count, created_at').eq('email', email).maybeSingle();
    const fresh = !row || Date.now() - Date.parse(row.created_at) > 3_600_000;
    if (!fresh && (row?.sent_count ?? 0) >= 5) return bad('We have sent several codes already. Please check your inbox and spam folder, or try again in an hour.', 429);
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    const { error } = await admin.from('programme_email_codes').upsert({ email, code_hash: await sha(`${email}:${code}`), expires_at: new Date(Date.now() + 15 * 60_000).toISOString(), attempts: 0, sent_count: fresh ? 1 : (row?.sent_count ?? 0) + 1, ...(fresh ? { created_at: new Date().toISOString() } : {}) });
    if (error) return bad('We could not send a code just now. Please try again in a few minutes.', 500);
    try {
      await sendEmail({ to: email, ...mail.code(code) });
    } catch (e) {
      console.error('programme code email failed', (e as Error).message);
      return bad('We could not send the email. Check the address, or try again in a few minutes.', 502);
    }
    return NextResponse.json({ ok: true, message: `We sent a 6-digit code to ${email}. It works for 15 minutes.` });
  }

  if (b.action === 'verify_code') {
    if (await rateLimited(request, 'programme-verify', 15, 15 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
    const email = text(b.email, 200).toLowerCase();
    const code = text(b.code, 10).replace(/\D/g, '');
    const { data: row } = await admin.from('programme_email_codes').select('code_hash, expires_at, attempts').eq('email', email).maybeSingle();
    if (!row || Date.parse(row.expires_at) < Date.now()) return bad('That code has expired. Please ask for a new one.');
    if (row.attempts >= 5) return bad('Too many wrong codes. Please ask for a new one.');
    if (row.code_hash !== (await sha(`${email}:${code}`))) {
      await admin.from('programme_email_codes').update({ attempts: row.attempts + 1 }).eq('email', email);
      return bad('That code is not right. Please check the email and try again.');
    }
    await admin.from('programme_email_codes').delete().eq('email', email);
    const now = new Date().toISOString();
    let { data: a } = await admin.from('programme_applications').select('*').eq('cohort', COHORT.key).eq('email', email).maybeSingle();
    if (a && a.status !== 'draft') return bad(`An application to ${COHORT.name} with this email has already been sent.`, 409);
    if (!a) ({ data: a } = await admin.from('programme_applications').insert({ cohort: COHORT.key, email, name: '', status: 'draft', email_verified_at: now, draft_step: 1 }).select('*').single());
    else await admin.from('programme_applications').update({ email_verified_at: now }).eq('id', a.id);
    if (!a) return bad('We could not start your application just now. Please try again in a few minutes.', 500);
    return NextResponse.json({ ok: true, draft: draftOf(a as ProgrammeApp & Record<string, unknown>) });
  }

  if (b.action === 'voice_url') {
    // The one-page form records the voice note before anything is saved, so no saved application is needed.
    if (await rateLimited(request, 'programme-voice', 8, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
    const path = `programme/${COHORT.key}/${crypto.randomUUID()}.webm`;
    const { data, error } = await admin.storage.from('scholarship-voice').createSignedUploadUrl(path);
    if (error || !data) return bad('Voice notes are not available just now. Please write your essay instead.', 503);
    return NextResponse.json({ ok: true, url: data.signedUrl, path });
  }

  // ---------------------------------------------------------------- the one-page application: everything at once
  // Details, the money choice and the application arrive together; the application is saved, then admitted
  // exactly as before (the checks and emails below). An unfinished application saved by the old step-by-step
  // form, with the same email, is completed by this one.
  let applying: (ProgrammeApp & Record<string, unknown>) | null = null;
  if (b.action === 'apply') {
    if (text(b.website, 100)) return NextResponse.json({ ok: true, outcome: 'received', message: 'Thank you.' }); // bots
    const email = text(b.email, 200).toLowerCase();
    if (!EMAIL.test(email)) return bad('That email address does not look right. Check it and type it again.');
    if (email !== text(b.email2, 200).toLowerCase()) return bad('The two email addresses are not the same. Type the same email in both boxes.');
    const { data: existing } = await admin.from('programme_applications').select('id, status, repeat_attempts').eq('cohort', COHORT.key).eq('email', email).maybeSingle();
    if (existing && existing.status !== 'draft') {
      await admin.from('programme_applications').update({ repeat_attempts: (existing.repeat_attempts ?? 0) + 1, updated_at: new Date().toISOString() }).eq('id', existing.id);
      return bad(`An application to ${COHORT.name} with this email has already been sent. One application per person: repeated applications lead to automatic disqualification. To change something, write to info@juainstitute.tech.`, 409);
    }
    const d = detailsRow(b);
    if ('error' in d) return bad(d.error);
    const funding = b.funding === 'self' ? 'self' : b.funding === 'aid' ? 'aid' : null;
    if (!funding) return bad('Please choose whether you are applying for a scholarship or paying yourself.');
    if (funding === 'aid' && b.refer_ack !== true) return bad('Please tick that you understand scholarship recipients must refer 2 to 3 new learners to Jua.');
    const self = funding === 'self';
    // Programmes the applicant would like to study: any number of live programmes (staff still assign the final ones).
    const asked = (Array.isArray(b.interests) ? b.interests : []).map((x) => text(x, 60)).filter(Boolean);
    const { data: liveCourses } = asked.length ? await admin.from('courses').select('slug').eq('status', 'live') : { data: [] as { slug: string }[] };
    const interests = [...new Set(asked)].filter((x) => (liveCourses ?? []).some((c) => c.slug === x));
    const row = {
      ...d.row,
      interests,
      funding,
      pay_plan: self ? (b.pay_plan === 'two' ? 'two' : 'full') : null,
      agreements: self ? {} : { refer_ack: true },
      suggested: self ? 'self' : null,
      requested: self ? 'self' : null,
      quick: {},
      points: null,
      draft_step: 5,
      updated_at: new Date().toISOString(),
    };
    const { data: saved, error } = existing
      ? await admin.from('programme_applications').update(row).eq('id', existing.id).eq('status', 'draft').select('*').single()
      : await admin.from('programme_applications').insert({ cohort: COHORT.key, email, status: 'draft', ...row }).select('*').single();
    if (error || !saved) return bad('We could not send your application just now. Please try again in a few minutes.', 500);
    applying = saved as ProgrammeApp & Record<string, unknown>;
  }

  // Every other step needs the applicant's saved application.
  const a = applying ?? (await draftBy(admin, b.draft));
  if (!a) return bad('Your saved application was not found. Please confirm your email again.', 401);
  const step = (n: number) => Math.max(Number(a.draft_step) || 1, n);
  const update = async (row: Record<string, unknown>) => {
    const { error } = await admin.from('programme_applications').update({ ...row, updated_at: new Date().toISOString() }).eq('id', a.id).eq('status', 'draft');
    return error ? bad('We could not save this just now. Please try again.', 500) : null;
  };

  // Back on the same device: what has been saved so far.
  if (b.action === 'resume') return NextResponse.json({ ok: true, draft: draftOf(a) });

  // ---------------------------------------------------------------- step 1: your details
  if (b.action === 'details') {
    const d = detailsRow(b);
    if ('error' in d) return bad(d.error);
    const err = await update({ ...d.row, draft_step: step(2) });
    return err ?? NextResponse.json({ ok: true, step: 2 });
  }

  // ---------------------------------------------------------------- step 2: the guidance group
  if (b.action === 'group') {
    if (guidanceLink(cfg) && b.joined !== true) return bad('Please join the guidance group, then tick the box.');
    const err = await update({ group_joined_at: b.joined === true ? new Date().toISOString() : null, draft_step: step(3) });
    return err ?? NextResponse.json({ ok: true, step: 3 });
  }

  // ---------------------------------------------------------------- step 3: funding
  if (b.action === 'funding') {
    const funding = b.funding === 'self' ? 'self' : b.funding === 'aid' ? 'aid' : null;
    if (!funding) return bad('Please choose how you will fund your programme.');
    const self = funding === 'self';
    if (!self && b.refer_ack !== true) return bad('Please tick that you understand scholarship recipients must refer 2 to 3 new learners to Jua.');
    const agreed = (a.agreements ?? {}) as Record<string, unknown>;
    const err = await update({ funding, agreements: self ? agreed : { ...agreed, refer_ack: true }, pay_plan: self ? (b.pay_plan === 'two' ? 'two' : 'full') : null, ...(self ? { suggested: 'self', requested: 'self', quick: {}, points: null, flags: [] } : {}), draft_step: self ? step(5) : step(4) });
    return err ?? NextResponse.json({ ok: true, step: self ? 5 : 4 });
  }

  // ---------------------------------------------------------------- step 4 (financial aid): the 4 screening questions
  if (b.action === 'suggest') {
    if (a.funding !== 'aid') return bad('These questions are for financial aid applicants.');
    const s: Screen = {};
    const given = (b.screen ?? {}) as Record<string, unknown>;
    for (const q of SCREEN) s[q.key] = text(given[q.key], 30);
    if (!screenComplete(s)) return bad('Please answer the 4 questions.');
    // Points stay on the server: the browser only learns the suggested option.
    const r = screen(s, cfg);
    const err = await update({ quick: s, points: r.total, suggested: r.suggestion, requested: r.suggestion, flags: r.flags, draft_step: step(5) });
    return err ?? NextResponse.json({ ok: true, step: 5, suggestion: r.suggestion, ...SUGGESTIONS[r.suggestion] });
  }

  if (b.action !== 'submit' && b.action !== 'apply') return bad('Unknown action.');

  // ---------------------------------------------------------------- the application (and admission)
  // The guidance group and the quick questions are no longer part of applying: the group is offered once the
  // application is sent, and staff decide awards from the full application.
  if (await rateLimited(request, 'programme', 6, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  if (text(b.website, 100)) return NextResponse.json({ ok: true, outcome: 'received', message: 'Thank you.' }); // bots
  if (!a.name || !a.dob) return bad('Please fill in your details.');
  if (a.funding !== 'self' && a.funding !== 'aid') return bad('Please choose whether you are applying for a scholarship or paying yourself.');
  if (a.funding === 'aid' && !(a.agreements as Record<string, unknown> | null)?.refer_ack) return bad('Please tick that you understand scholarship recipients must refer 2 to 3 new learners to Jua.');

  const hours = pick(b.hours, HOURS);
  const essay = text(b.essay, 6000);
  const voicePath = VOICE.test(text(b.voice_path, 200)) ? text(b.voice_path, 200) : null;
  const voiceSeconds = voicePath ? Math.round(Number(b.voice_seconds) || 0) : null;
  const agreements = (b.agreements ?? {}) as Record<string, unknown>;
  if (!hours) return bad('Please say how many hours a week you can give.');
  if (b.weekly_ok !== 'yes' && b.weekly_ok !== 'no') return bad('Please say whether you can attend one live class every week.');
  if (voicePath) {
    if (!voiceSeconds || voiceSeconds < VOICE_MIN_S || voiceSeconds > VOICE_MAX_S + 5) return bad('Your voice note must be between 1 and 3 minutes.');
  } else if (!words(essay)) return bad('Please write your essay, or record a voice note instead.');
  if (b.pledge !== true) return bad('Please tick the pledge.');
  const pledgeName = text(b.pledge_name, 120);
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();
  if (norm(pledgeName) !== norm(a.name)) return bad('Please type your full name as your signature, exactly as you wrote it at the top.');
  if (AGREEMENTS.some((x) => agreements[x.key] !== true)) return bad('Please accept every agreement.');

  // Duplicates: the same phone, or the same name and date of birth, is flagged for staff (families share phones).
  const flags = [...(a.flags ?? [])];
  const { data: others } = await admin.from('programme_applications').select('name, phone, dob').eq('cohort', COHORT.key).neq('status', 'draft').neq('id', a.id).limit(5000);
  const samePhone = (others ?? []).find((o) => o.phone && digits(o.phone) === digits(a.phone ?? ''));
  if (samePhone) flags.push(`Same phone number as ${samePhone.name}'s application`);
  if ((others ?? []).some((o) => o.dob === a.dob && norm(o.name ?? '') === norm(a.name))) flags.push('Same full name and date of birth as another application');

  // Admission: age range, weekly attendance, 5+ hours, a complete essay. Under 18 or under 5 hours: on condition.
  const age = ageOn(a.dob)!;
  const weeklyOk = b.weekly_ok === 'yes';
  const ageOk = age >= cfg.age_min && age <= cfg.age_max;
  const conditions = [...(age < 18 ? ['guardian'] : []), ...(hours === 'under5' ? ['hours'] : [])];
  const admission = !weeklyOk || !ageOk ? 'not_admitted' : conditions.length ? 'conditional' : 'admitted';
  const self = a.funding === 'self';
  const status = admission === 'not_admitted' ? 'not_admitted' : admission === 'conditional' ? 'conditional' : self ? 'awaiting_payment' : 'received';
  const now = new Date().toISOString();
  const { data: saved, error } = await admin
    .from('programme_applications')
    .update({
      hours, weekly_ok: weeklyOk, essay: essay || null, voice_path: voicePath, voice_seconds: voiceSeconds, pledge_name: pledgeName,
      agreements: { ...((a.agreements ?? {}) as Record<string, unknown>), ...Object.fromEntries(AGREEMENTS.map((x) => [x.key, true])) },
      heard: HEARD.includes(text(b.heard, 60)) ? text(b.heard, 60) : null,
      referral: text(b.referral, 40).toUpperCase() || null,
      flags, admission, conditions: admission === 'conditional' ? conditions : [], status, submitted_at: now, created_at: now, updated_at: now,
    })
    .eq('id', a.id)
    .eq('status', 'draft')
    .select('*')
    .single();
  if (error || !saved) {
    console.error('programme application failed', error?.message);
    return bad('We could not send your application right now. Please try again in a few minutes.', 500);
  }
  const app = saved as ProgrammeApp;
  const group = guidanceLink(cfg);

  if (admission === 'not_admitted') {
    const why = !weeklyOk
      ? `The Jua Programme needs every learner to attend one live class every week and complete their weekly work, so we can't admit you to ${COHORT.name}.`
      : `The Jua Programme is for young people aged ${cfg.age_min} to ${cfg.age_max} on ${COHORT.startsLabel}, so we can't admit you to ${COHORT.name}.`;
    return NextResponse.json({ ok: true, outcome: 'not_admitted', message: `${why} If you think this is a mistake, write to info@juainstitute.tech.` });
  }
  if (admission === 'conditional') {
    const by = inDays(7);
    await send(app.email, mail.conditional(app, conditionsText(conditions), by));
    return NextResponse.json({ ok: true, outcome: 'conditional', message: `Admitted on condition. To complete your admission, please ${conditionsText(conditions)} by ${by}. We have emailed you the link.`, link: offerUrl(app.token), group });
  }
  if (self) {
    await send(app.email, mail.selfPay(app));
    return NextResponse.json({ ok: true, outcome: 'self', message: `Admitted. Pay ${app.pay_plan === 'two' ? 'your first instalment of US$25' : 'US$50'} to confirm your place: your admission letter is ready as soon as your payment is confirmed.`, link: offerUrl(app.token), group });
  }
  await send(app.email, mail.received(app, SUGGESTIONS[app.suggested as keyof typeof SUGGESTIONS]?.title ?? '', group, await followLinks(admin)));
  return NextResponse.json({ ok: true, outcome: 'received', message: "Admitted. We'll email your scholarship decision once we've reviewed your application.", group });
}

// ---------------------------------------------------------------- the applicant's offer page

async function offer(request: Request, b: Record<string, unknown>, admin: ReturnType<typeof createAdminClient>) {
  if (await rateLimited(request, 'programme-offer', 20, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  const app = await loadApp(admin, { token: text(b.token, 40) });
  if (!app) return bad('This link is not valid.', 404);
  const now = new Date().toISOString();

  switch (b.action) {
    case 'guardian_url': {
      if (app.status !== 'conditional' || !app.conditions.includes('guardian')) return bad('Nothing to upload.');
      const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' } as Record<string, string>)[text(b.type, 40)];
      if (!ext) return bad('Please upload a photo (JPG or PNG) or a PDF.');
      const path = `programme/${COHORT.key}/guardian/${app.id}-${Date.now()}.${ext}`;
      const { data, error } = await admin.storage.from('scholarship-voice').createSignedUploadUrl(path);
      if (error || !data) return bad('Uploads are not available just now. Please try again later.', 503);
      return NextResponse.json({ ok: true, url: data.signedUrl, path });
    }

    case 'conditions': {
      if (app.status !== 'conditional') return bad('There is nothing to complete.');
      const update: Record<string, unknown> = { updated_at: now };
      if (app.conditions.includes('guardian')) {
        const path = text(b.guardian_path, 200);
        if (!GUARDIAN.test(path) || !path.includes(app.id)) return bad('Please upload your guardian consent first.');
        update.guardian_path = path;
      }
      if (app.conditions.includes('hours') && b.hours_ok !== true) return bad('Please confirm you can give 5 hours a week.');
      update.conditions_met_at = now;
      update.admission = 'admitted';
      update.status = app.requested === 'self' ? 'awaiting_payment' : 'received';
      await admin.from('programme_applications').update(update).eq('id', app.id).eq('status', 'conditional');
      if (app.requested === 'self') await send(app.email, mail.selfPay(app));
      else await send(app.email, mail.received(app, SUGGESTIONS[app.suggested as keyof typeof SUGGESTIONS]?.title ?? '', guidanceLink(await programmeSettings(admin)), await followLinks(admin)));
      return NextResponse.json({ ok: true, message: app.requested === 'self' ? 'Thank you. You are admitted: pay below to confirm your place.' : "Thank you. You are admitted. We'll email your scholarship decision once we've reviewed your application." });
    }

    case 'accept': {
      // Full scholarship: accepting confirms the place. Partial: accepting is done by paying.
      if (app.status !== 'offered' || app.award !== 'full') return bad('There is no offer to accept.');
      if (app.offer_expires_at && Date.parse(app.offer_expires_at) < Date.now()) return bad('This offer has expired. Please write to info@juainstitute.tech.');
      app.accepted_at = now;
      await admit(admin, app);
      return NextResponse.json({ ok: true, message: `Your place is confirmed. Welcome to the Jua Programme! Orientation runs ${COHORT.orientationLabel}.` });
    }

    case 'pay': {
      if (!['awaiting_payment', 'offered', 'admitted'].includes(app.status)) return bad('There is nothing to pay.');
      if (app.status === 'offered' && app.offer_expires_at && Date.parse(app.offer_expires_at) < Date.now()) return bad('This offer has expired. Please write to info@juainstitute.tech.');
      const d = await dueOf(admin, app);
      if (d.next <= 0) return bad('Nothing is owed.');
      if (app.status === 'awaiting_payment') {
        const cfg = await programmeSettings(admin);
        if ((await placesUsed(admin)).self >= cfg.places.self) return bad('The self-sponsored places for this cohort are full. Please write to info@juainstitute.tech and we will put you on the waiting list.');
      }
      const method = b.method === 'momo' ? 'momo' : 'mpesa';
      const currency = (['KES', 'RWF', 'USD'] as const).find((c) => c === b.currency) ?? 'KES';
      const amount = Number(b.amount);
      const reference = text(b.reference, 40).toUpperCase();
      if (!(amount > 0)) return bad('Please give the amount you paid.');
      if (!/^[A-Z0-9-]{6,30}$/.test(reference)) return bad('Please type the transaction code from your confirmation message.');
      const { error } = await reportPayment(admin, app, { amount, currency, method, reference });
      if (error) return bad(error.code === '23505' ? 'That transaction code has already been used.' : 'We could not save this. Please try again.', error.code === '23505' ? 409 : 500);
      return NextResponse.json({ ok: true, message: 'Thank you. We will check your payment and confirm it by email, usually within a day.' });
    }

    case 'card': {
      if (!paystackReady()) return bad('Card payments are coming soon. Please pay by M-Pesa or MTN MoMo.');
      if (!['awaiting_payment', 'offered', 'admitted'].includes(app.status)) return bad('There is nothing to pay.');
      const d = await dueOf(admin, app);
      if (d.next <= 0) return bad('Nothing is owed.');
      const s = await accessSettings(admin);
      const kes = Math.ceil(d.next * s.usd_to_kes);
      const reference = `JP-${app.id.slice(0, 8)}-${Date.now().toString(36)}`.toUpperCase();
      const { error } = await reportPayment(admin, app, { amount: kes, currency: 'KES', method: 'card', reference });
      if (error) return bad('We could not start the payment. Please try again.', 500);
      const r = await startPayment({ email: app.email, amountMinor: kes * 100, currency: 'KES', reference, callbackUrl: `${offerUrl(app.token)}?ref=${reference}`, metadata: { programme_application: app.id } });
      if ('error' in r) return bad(r.error, 502);
      return NextResponse.json({ ok: true, url: r.url });
    }

    case 'card_check': {
      const reference = text(b.reference, 60).toUpperCase();
      const { data: p } = await admin.from('programme_payments').select('id, status, amount').eq('application_id', app.id).eq('method', 'card').eq('reference', reference).maybeSingle();
      if (!p) return bad('Payment not found.', 404);
      if (p.status === 'confirmed') return NextResponse.json({ ok: true, message: 'Your payment is confirmed. Thank you!' });
      const v = await verifyPayment(reference);
      if (!v?.paid || v.currency !== 'KES' || v.amountMinor < Number(p.amount) * 100) return NextResponse.json({ ok: false, message: 'The payment has not gone through yet.' });
      const r = await confirmPayment(admin, p.id, 'Paystack');
      return NextResponse.json({ ok: r.ok, message: 'Your payment is confirmed. Thank you!' });
    }
  }
  return bad('Unknown action.');
}

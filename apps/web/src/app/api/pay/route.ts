import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSessionUser, isAdmin, rateLimited } from '@/lib/auth/guards';
import { AID_KINDS, chargeFor, courseFee, feeSettings, kes, usd, type AidKind } from '@/lib/fees';
import { startPayment } from '@/lib/paystack';
import { notify } from '@/lib/portal/core';

/** Fees and financial aid for learners, and gifts to the headquarters (no account needed). */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function signedIn() {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  return user ?? (await getSessionUser());
}

export async function POST(request: Request) {
  if (await rateLimited(request, 'pay', 20, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const origin = new URL(request.url).origin;

  // A gift to Jua's headquarters: anyone, with or without an account.
  if (b.action === 'donate') {
    const currency = b.currency === 'USD' ? 'USD' : 'KES';
    const amount = Math.round(Number(b.amount) || 0);
    const email = text(b.email, 200).toLowerCase();
    if (currency === 'KES' ? amount < 100 : amount < 1) return bad(currency === 'KES' ? 'The smallest gift online is KSh 100.' : 'The smallest gift online is US$1.');
    if (amount > (currency === 'KES' ? 5_000_000 : 50_000)) return bad('For a gift this large, please write to info@juainstitute.tech and we will help.');
    if (!EMAIL.test(email)) return bad('Type your email: Paystack sends your receipt there.');
    const reference = `jua_gift_${crypto.randomUUID()}`;
    const { error } = await admin.from('checkouts').insert({ reference, purpose: 'donation', amount_minor: amount * 100, currency, donor_name: text(b.name, 120) || null, donor_email: email });
    if (error) return bad('Giving online is not open yet. Please try again soon.', 503);
    const started = await startPayment({ email, amountMinor: amount * 100, currency, reference, callbackUrl: `${origin}/support?gift=${reference}#give`, metadata: { purpose: 'headquarters gift' } });
    return 'url' in started ? NextResponse.json({ url: started.url }) : bad(started.error, 503);
  }

  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  const courseId = text(b.course_id, 40);
  const { data: enr } = await admin.from('enrollments').select('course_id, course:courses(title)').eq('user_id', user.id).eq('course_id', courseId).maybeSingle();
  if (!enr) return bad('Join the course first.');
  const title = (Array.isArray(enr.course) ? enr.course[0] : (enr.course as { title: string } | null))?.title ?? 'this course';
  const fee = await courseFee(admin, user.id, courseId, { staff: isAdmin(user.email) });
  if (!fee.ready) return bad('Fees and financial aid open soon.', 503);
  const now = new Date().toISOString();

  switch (b.action) {
    case 'self': {
      const { error } = await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'self', updated_at: now });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `You chose to pay ${usd(fee.remainingUsd)} for ${title} yourself.` });
    }

    case 'apply': {
      const kind = text(b.kind, 10) as AidKind;
      if (!(kind in AID_KINDS)) return bad('Choose the kind of support you need.');
      if (fee.application && fee.application.status === 'submitted') return bad('You already have an application for this course. We will write to you soon.');
      const a = (b.answers ?? {}) as Record<string, unknown>;
      const answers = {
        situation: text(a.situation, 60),
        income: text(a.income, 60),
        where: text(a.where, 60),
        device: text(a.device, 60),
        phone: text(a.phone, 40),
        need: text(a.need, 2000),
        goal: text(a.goal, 2000),
      };
      if (!answers.situation || !answers.need || !answers.goal) return bad('Please answer the questions about your situation, why you need support, and how the course will help you.');
      const { error } = await admin.from('aid_applications').insert({ user_id: user.id, course_id: courseId, kind, answers });
      if (error) return bad(error.message, 500);
      await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'aid', updated_at: now });
      await notify(admin, user.id, 'Financial aid application received', `We are reviewing your ${AID_KINDS[kind].title.toLowerCase()} application for ${title}. Week 1 stays open while you wait.`, '/dashboard/fees');
      return NextResponse.json({ ok: true, message: 'Thank you. Your application is with us. We will tell you here and by notification when it is decided.' });
    }

    case 'withdraw': {
      const id = text(b.id, 40);
      const { error } = await admin.from('aid_applications').update({ status: 'withdrawn', updated_at: now }).eq('id', id).eq('user_id', user.id).eq('status', 'submitted');
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Your application was withdrawn.' });
    }

    case 'pay': {
      // The amount always comes from the server: what is still owed for this course.
      if (fee.covered) return bad(fee.exempt ? 'This course is free for you.' : 'This course is already paid. Thank you!');
      const currency = b.currency === 'USD' ? 'USD' : 'KES';
      const s = await feeSettings(admin);
      const amountMinor = chargeFor(fee.remainingUsd, currency, s);
      const reference = `jua_tuition_${crypto.randomUUID()}`;
      const { error } = await admin.from('checkouts').insert({ reference, purpose: 'tuition', user_id: user.id, course_id: courseId, amount_minor: amountMinor, currency });
      if (error) return bad(error.message, 500);
      if (!fee.plan) await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'self', updated_at: now });
      const started = await startPayment({
        email: user.email ?? '',
        amountMinor,
        currency,
        reference,
        callbackUrl: `${origin}/dashboard/fees?ref=${reference}`,
        metadata: { purpose: 'tuition', course: title, amount: currency === 'KES' ? kes(amountMinor / 100) : usd(amountMinor / 100) },
      });
      return 'url' in started ? NextResponse.json({ url: started.url }) : bad(started.error, 503);
    }
  }
  return bad('Unknown action.');
}

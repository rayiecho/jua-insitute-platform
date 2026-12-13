import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSessionUser, isAdmin, rateLimited } from '@/lib/auth/guards';
import { loadAccess, nextAmountUsd } from '@/lib/access';
import { currentRound, scoreApplication, slots, tierFree, TIERS } from '@/lib/access/scholarships';
import { tell, useReferral } from '@/lib/access/money';
import { startPayment, paystackReady } from '@/lib/paystack';
import { T } from '@/content/access-text';
import type { Tier } from '@/lib/access/rules';

/**
 * Learner actions on access: the scholarship application (saved as they go), accepting an award,
 * choosing how to pay, sending an M-Pesa/MoMo code for staff to confirm, and paying online.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const pick = (v: unknown, list: readonly string[]) => (typeof v === 'string' && list.includes(v) ? v : '');

async function signedIn() {
  const auth = await createServerSupabaseClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  return user ?? (await getSessionUser());
}

function cleanAnswers(a: Record<string, unknown>) {
  const f = T.form;
  return {
    name: text(a.name, 120),
    phone: text(a.phone, 40),
    email: text(a.email, 160),
    country: pick(a.country, ['Kenya', 'Rwanda', 'Uganda', 'Tanzania', 'Other']),
    county: text(a.county, 80),
    age: pick(a.age, f.ages),
    doing: pick(a.doing, f.doing),
    internet: pick(a.internet, f.internet),
    afford: pick(a.afford, f.afford),
    why: text(a.why, 3000),
    pledge: a.pledge === true,
    referral: text(a.referral, 40).toUpperCase(),
  };
}

export async function POST(request: Request) {
  if (await rateLimited(request, 'access', 60, 10 * 60_000)) return bad('Too many tries. Please wait a few minutes.', 429);
  const user = await signedIn();
  if (!user) return bad('Please sign in.', 401);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const courseId = text(b.course_id, 40);
  const { data: enr } = await admin.from('enrollments').select('course_id').eq('user_id', user.id).eq('course_id', courseId).maybeSingle();
  if (!enr) return bad('Join the course first.');
  const a = await loadAccess(admin, user.id, courseId, { staff: isAdmin(user.email) });
  if (!a.ready) return bad('Scholarships and payments open very soon.', 503);
  const now = new Date().toISOString();
  const app = a.application && ['draft', 'submitted', 'under_review', 'awarded', 'accepted', 'paused', 'waitlisted'].includes(a.application.status) ? a.application : null;

  switch (b.action) {
    // ---------------------------------------------------------------- the application
    case 'save': {
      if (app && app.status !== 'draft') return bad('Your application is already sent.');
      const answers = cleanAnswers((b.answers ?? {}) as Record<string, unknown>);
      const tier = (pick(b.tier, TIERS) || null) as Tier | null;
      const voice = text(b.voice_path, 200) || undefined;
      if (app) {
        const { error } = await admin.from('scholarship_applications').update({ answers, tier_requested: tier, ...(voice ? { voice_path: voice } : {}), updated_at: now }).eq('id', app.id);
        return error ? bad(error.message, 500) : NextResponse.json({ ok: true, id: app.id });
      }
      const round = await currentRound(admin);
      const { data, error } = await admin.from('scholarship_applications').insert({ user_id: user.id, course_id: courseId, round_id: round?.id ?? null, answers, tier_requested: tier, voice_path: voice ?? null }).select('id').single();
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, id: data.id });
    }

    case 'submit': {
      if (!app || app.status !== 'draft') return bad('Fill in the form first.');
      const answers = cleanAnswers((b.answers ?? app.answers) as Record<string, unknown>);
      const tier = (pick(b.tier, TIERS) || app.tier_requested) as Tier | null;
      const missingField = !answers.name ? 'your name' : !answers.phone ? 'your phone number' : !answers.country ? 'your country' : !answers.age ? 'your age' : !answers.doing ? 'what you are doing now' : !answers.internet ? 'how you get internet' : !answers.afford ? 'what you can afford' : !tier ? 'which scholarship' : null;
      if (missingField) return bad(`Please add ${missingField}.`);
      const { data: full } = await admin.from('scholarship_applications').select('voice_path').eq('id', app.id).maybeSingle();
      if (!answers.why && !full?.voice_path) return bad('Please tell us why you want to finish this course: write a few sentences or record a voice note.');
      if (!answers.pledge) return bad('Please tick the pledge.');
      const round = await currentRound(admin);
      let status = 'submitted';
      if (round) {
        const s = await slots(admin, round);
        if (!tierFree(s, tier!)) {
          if (tier === 'full' && s.partial.left > 0) return bad(T.fullTaken);
          status = 'waitlisted';
        }
      } else status = 'waitlisted';
      if (answers.referral) await useReferral(admin, user.id, answers.referral);
      const score = await scoreApplication(admin, { user_id: user.id, course_id: courseId, answers, voice_path: full?.voice_path, tier_requested: tier }).catch(() => null);
      const { error } = await admin.from('scholarship_applications').update({ answers, tier_requested: tier, status, round_id: round?.id ?? null, score, submitted_at: now, updated_at: now }).eq('id', app.id).eq('status', 'draft');
      if (error) return bad(error.message, 500);
      await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'aid', updated_at: now });
      await tell(admin, user.id, 'Scholarship application received', status === 'waitlisted' ? T.allTaken : T.received, `/dashboard/access?course=${courseId}`);
      return NextResponse.json({ ok: true, message: status === 'waitlisted' ? T.allTaken : T.received });
    }

    case 'withdraw': {
      if (!app || !['draft', 'submitted', 'under_review', 'waitlisted'].includes(app.status)) return bad('Nothing to withdraw.');
      await admin.from('scholarship_applications').update({ status: 'withdrawn', updated_at: now }).eq('id', app.id);
      return NextResponse.json({ ok: true, message: 'Your application was withdrawn.' });
    }

    case 'accept': {
      if (!app || app.status !== 'awarded') return bad('There is no award to accept.');
      if (app.offer_expires_at && new Date(app.offer_expires_at).getTime() < Date.now()) return bad(T.expired);
      const { error } = await admin.from('scholarship_applications').update({ status: 'accepted', accepted_at: now, updated_at: now }).eq('id', app.id).eq('status', 'awarded');
      if (error) return bad(error.message, 500);
      await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'aid', price_usd: a.funding?.price_usd ?? a.settings.course_price_usd, updated_at: now });
      return NextResponse.json({ ok: true, message: T.accepted });
    }

    case 'voice_url': {
      // A private upload link for the voice note (bucket "scholarship-voice").
      if (!app || app.status !== 'draft') return bad('Save the form first.');
      const path = `${user.id}/${app.id}-${Date.now()}.webm`;
      const { data, error } = await admin.storage.from('scholarship-voice').createSignedUploadUrl(path);
      if (error || !data) return bad('Voice notes are not available yet. Please write your answer.', 503);
      return NextResponse.json({ ok: true, url: data.signedUrl, path });
    }

    // ---------------------------------------------------------------- paying
    case 'plan': {
      const plan = b.plan === 'parts' ? 'parts' : 'full';
      // The price is fixed the first time: the founding price if it is on and places are left.
      let price = a.funding?.price_usd ?? null;
      let founding = a.funding?.founding ?? false;
      if (price == null) {
        price = a.settings.course_price_usd;
        if (a.settings.founding_price_enabled && !a.hub && a.coveredPct === 0) {
          const { count } = await admin.from('course_funding').select('user_id', { count: 'exact', head: true }).eq('founding', true);
          if ((count ?? 0) < a.settings.founding_price_limit) {
            price = a.settings.founding_price_usd;
            founding = true;
          }
        }
      }
      const { error } = await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: app && ['awarded', 'accepted'].includes(app.status) ? 'aid' : 'self', price_usd: price, founding, instalments: plan === 'parts' ? Math.min(3, a.settings.max_instalments) : 1, updated_at: now });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true });
    }

    case 'manual': {
      const method = b.method === 'momo' ? 'momo' : 'mpesa';
      const code = text(b.code, 30).toUpperCase().replace(/\s+/g, '');
      const amount = Math.round(Number(b.amount) * 100) / 100;
      const currency = method === 'momo' ? 'RWF' : 'KES';
      if (!/^[A-Z0-9]{6,20}$/.test(code)) return bad('Type the transaction code from your payment message, for example QK7H2XR4PL.');
      if (!(amount > 0)) return bad('Type the amount you paid.');
      if (a.remainingUsd <= 0.01) return bad(T.pay.paidAll);
      const { error } = await admin.from('manual_payments').insert({ user_id: user.id, course_id: courseId, method, code, amount, currency });
      if (error) return bad(error.code === '23505' ? 'This transaction code was already sent.' : error.message, error.code === '23505' ? 400 : 500);
      if (!a.funding) await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'self', price_usd: a.priceUsd, updated_at: now });
      return NextResponse.json({ ok: true, message: T.pay.waiting });
    }

    case 'online': {
      if (!paystackReady()) return bad('Online payment is not switched on yet.', 503);
      const plan = b.plan === 'parts' ? 'parts' : 'full';
      const due = nextAmountUsd(a, plan);
      if (!(due > 0)) return bad(T.pay.paidAll);
      const currency = b.currency === 'USD' ? 'USD' : 'KES';
      const amountMinor = currency === 'KES' ? Math.round(due * a.settings.usd_to_kes) * 100 : Math.round(due * 100);
      const reference = `jua_tuition_${crypto.randomUUID()}`;
      const { error } = await admin.from('checkouts').insert({ reference, purpose: 'tuition', user_id: user.id, course_id: courseId, amount_minor: amountMinor, currency });
      if (error) return bad(error.message, 500);
      if (!a.funding) await admin.from('course_funding').upsert({ user_id: user.id, course_id: courseId, plan: 'self', price_usd: a.priceUsd, updated_at: now });
      const origin = new URL(request.url).origin;
      const started = await startPayment({ email: user.email ?? '', amountMinor, currency, reference, callbackUrl: `${origin}/dashboard/access?course=${courseId}&ref=${reference}`, metadata: { purpose: 'tuition', course: a.course.title } });
      return 'url' in started ? NextResponse.json({ url: started.url }) : bad(started.error, 503);
    }
  }
  return bad('Unknown action.');
}

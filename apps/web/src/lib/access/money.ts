import type { SupabaseClient } from '@supabase/supabase-js';
import { accessSettings, toUsd } from './index';
import { notify, receiptNo, tryEmail } from '@/lib/portal/core';

/**
 * Money after it arrives: the receipt (payments), 20% to the Jua Foundation Scholarship Fund for
 * full-price payments, and 20% commission for the marketer who referred the learner.
 * Manual M-Pesa/MoMo confirmations and Paystack both end here, so an automatic M-Pesa or MoMo
 * integration only has to call recordTuition() too.
 */
type Db = SupabaseClient;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** In-app notification and an email. */
export async function tell(admin: Db, userId: string, title: string, body: string, href: string) {
  await notify(admin, userId, title, body, href).catch(() => undefined);
  const { data: u } = await admin.from('platform_users').select('email').eq('id', userId).maybeSingle();
  if (u?.email) await tryEmail(u.email, title, `${body}\n\nOpen it here: https://juainstitute.tech${href}`);
}

/** Fund share and commission for one payment (safe to call twice: each is unique per payment). */
export async function afterPayment(admin: Db, paymentId: string) {
  const { data: p } = await admin.from('payments').select('id, user_id, course_id, amount, currency, created_at, voided').eq('id', paymentId).maybeSingle();
  if (!p || p.voided || !p.course_id) return;
  const s = await accessSettings(admin);
  const paidUsd = toUsd(Number(p.amount), p.currency, s);
  const [{ data: fund }, { data: apps }, { data: ref }] = await Promise.all([
    // One Jua fee for every course: the price and any scholarship belong to the learner.
    admin.from('course_funding').select('price_usd, founding').eq('user_id', p.user_id).not('price_usd', 'is', null).limit(1).maybeSingle(),
    admin.from('scholarship_applications').select('status, tier_awarded').eq('user_id', p.user_id).in('status', ['awarded', 'accepted']),
    admin.from('referrals').select('code, referral_codes(marketer_id)').eq('user_id', p.user_id).maybeSingle(),
  ]);
  // Full price: the standard price, not the founding offer, and no scholarship.
  const fullPrice = !fund?.founding && !(apps ?? []).length && (fund?.price_usd == null || Number(fund.price_usd) >= s.course_price_usd);
  if (fullPrice && s.scholarship_fund_share > 0) await admin.from('fund_ledger').upsert({ payment_id: p.id, amount_usd: r2(paidUsd * s.scholarship_fund_share) }, { onConflict: 'payment_id', ignoreDuplicates: true });
  const rc = ref?.referral_codes as { marketer_id?: string | null } | { marketer_id?: string | null }[] | null | undefined;
  const marketer = Array.isArray(rc) ? rc[0]?.marketer_id : rc?.marketer_id;
  if (marketer && s.marketer_commission_share > 0) {
    const month = new Date(new Date(p.created_at).getTime() + 3 * 3_600_000).toISOString().slice(0, 7);
    await admin.from('commissions').upsert({ payment_id: p.id, marketer_id: marketer, amount_usd: r2(paidUsd * s.marketer_commission_share), month }, { onConflict: 'payment_id', ignoreDuplicates: true });
  }
}

/** Record a tuition payment (with a receipt), then the fund share and commission. */
export async function recordTuition(admin: Db, p: { userId: string; courseId: string; amount: number; currency: 'KES' | 'USD' | 'RWF'; method: string; reference: string; recordedBy: string }) {
  const { data: course } = await admin.from('courses').select('title').eq('id', p.courseId).maybeSingle();
  const { data: pay, error } = await admin
    .from('payments')
    .insert({ user_id: p.userId, course_id: p.courseId, description: `Tuition: ${course?.title ?? 'course'}`, amount: p.amount, currency: p.currency, method: p.method, reference: p.reference, recorded_by: p.recordedBy })
    .select('id, receipt_no')
    .single();
  if (error || !pay) throw new Error(error?.message ?? 'Could not record the payment');
  await afterPayment(admin, pay.id).catch((e) => console.error('afterPayment', e));
  await tell(admin, p.userId, 'Payment received', `Thank you. Your payment for ${course?.title ?? 'your course'} is confirmed. Receipt ${receiptNo(pay.receipt_no)} is in Documents & certificates.`, '/dashboard/documents');
  return pay;
}

// ------------------------------------------------------------------ referral codes
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomPart = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHA[b % ALPHA.length]).join('');

/** A learner's own code, made the first time it is needed, e.g. AMINA-7K3Q. */
export async function learnerCode(admin: Db, userId: string): Promise<string | null> {
  const { data } = await admin.from('referral_codes').select('code').eq('user_id', userId).maybeSingle();
  if (data?.code) return data.code;
  const { data: u } = await admin.from('platform_users').select('first_name').eq('id', userId).maybeSingle();
  const stem = (u?.first_name ?? 'JUA').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'JUA';
  for (let i = 0; i < 4; i++) {
    const code = `${stem}-${randomPart(4)}`;
    const { error } = await admin.from('referral_codes').insert({ code, user_id: userId });
    if (!error) return code;
    if (error.code === '23505' && /user_id/.test(error.message)) break;
  }
  return (await admin.from('referral_codes').select('code').eq('user_id', userId).maybeSingle()).data?.code ?? null;
}

export async function marketerCode(admin: Db, marketerId: string, name: string) {
  const stem = name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'JUA';
  for (let i = 0; i < 4; i++) {
    const code = `${stem}-${randomPart(4)}`;
    const { error } = await admin.from('referral_codes').insert({ code, marketer_id: marketerId });
    if (!error) return code;
  }
  return null;
}

/** Remember who referred a learner (the first code only; never their own). */
export async function useReferral(admin: Db, userId: string, raw: string) {
  const code = raw.trim().toUpperCase().slice(0, 40);
  if (!code) return false;
  const { data: rc } = await admin.from('referral_codes').select('code, user_id').eq('code', code).maybeSingle();
  if (!rc || rc.user_id === userId) return false;
  const { error } = await admin.from('referrals').insert({ user_id: userId, code: rc.code });
  return !error;
}

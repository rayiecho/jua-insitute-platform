import type { SupabaseClient } from '@supabase/supabase-js';
import { verifyPayment } from '@/lib/paystack';
import { feeSettings } from '@/lib/fees';
import { notify, receiptNo } from '@/lib/portal/core';
import { afterPayment } from '@/lib/access/money';

/**
 * Settle a Paystack checkout once Paystack says it is paid: tuition becomes a payment (with a
 * receipt), a gift is added to the headquarters fund. Safe to call many times: only the first
 * call that moves the checkout from pending to paid does anything.
 */
type Db = SupabaseClient;
type Row = { reference: string; purpose: 'tuition' | 'donation'; user_id: string | null; course_id: string | null; amount_minor: number; currency: 'KES' | 'USD'; status: string; donor_name: string | null; created_at: string };

export async function settleCheckout(admin: Db, reference: string): Promise<'paid' | 'pending' | 'failed' | 'unknown'> {
  const { data: row } = await admin.from('checkouts').select('*').eq('reference', reference).maybeSingle<Row>();
  if (!row) return 'unknown';
  if (row.status === 'paid') return 'paid';
  if (row.status !== 'pending') return 'failed';
  const v = await verifyPayment(reference);
  if (!v) return 'pending';
  if (!v.paid) {
    // Paystack keeps an unpaid checkout open for a while; after a day it is abandoned.
    if (['failed', 'abandoned', 'reversed'].includes(v.status) || Date.now() - new Date(row.created_at).getTime() > 86_400_000) {
      await admin.from('checkouts').update({ status: v.status === 'failed' ? 'failed' : 'abandoned' }).eq('reference', reference).eq('status', 'pending');
      return 'failed';
    }
    return 'pending';
  }
  // Paid: the amount and currency must be what we asked for.
  if (v.currency !== row.currency || v.amountMinor < row.amount_minor) return 'unknown';
  const { data: claimed } = await admin.from('checkouts').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('reference', reference).eq('status', 'pending').select('reference');
  if (!claimed?.length) return 'paid'; // another request settled it first
  const amount = row.amount_minor / 100;
  const method = v.channel === 'mobile_money' ? 'M-Pesa (Paystack)' : v.channel === 'bank_transfer' || v.channel === 'bank' ? 'Bank (Paystack)' : 'Card (Paystack)';

  if (row.purpose === 'tuition' && row.user_id) {
    const { data: course } = row.course_id ? await admin.from('courses').select('title').eq('id', row.course_id).maybeSingle() : { data: null };
    const { data: pay } = await admin
      .from('payments')
      .insert({ user_id: row.user_id, course_id: row.course_id, description: `Tuition: ${course?.title ?? 'course'}`, amount, currency: row.currency, method, reference, recorded_by: 'Paystack' })
      .select('id, receipt_no')
      .single();
    if (pay) {
      await admin.from('checkouts').update({ payment_id: pay.id }).eq('reference', reference);
      await afterPayment(admin, pay.id).catch((e) => console.error('afterPayment', e));
      await notify(admin, row.user_id, 'Payment received', `Thank you. Receipt ${receiptNo(pay.receipt_no)} is ready to download.`, '/dashboard/documents');
    }
  }
  if (row.purpose === 'donation') {
    const s = await feeSettings(admin);
    const { data } = await admin.from('app_integrations').select('value').eq('key', 'fundraising').maybeSingle();
    const f = (data?.value ?? {}) as { raised?: number; contributors?: number; goal?: number };
    const add = row.currency === 'KES' ? amount : amount * s.usd_to_kes;
    await admin.from('app_integrations').upsert({ key: 'fundraising', value: { ...f, raised: Math.round((Number(f.raised) || 0) + add), contributors: (Number(f.contributors) || 0) + 1 }, updated_at: new Date().toISOString() });
  }
  return 'paid';
}

/** Check every open checkout of a learner (for example when they come back from Paystack). */
export async function settleOpen(admin: Db, userId: string) {
  const { data } = await admin.from('checkouts').select('reference').eq('user_id', userId).eq('status', 'pending').limit(10);
  for (const c of data ?? []) await settleCheckout(admin, c.reference).catch(() => 'unknown');
}

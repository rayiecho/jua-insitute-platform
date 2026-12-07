import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireStaff } from '@/lib/auth/staff';
import { accessSettings, cleanSettings } from '@/lib/access';
import { scoreApplication, slots, tierFree, tierName, tierShort, TIERS, type Round } from '@/lib/access/scholarships';
import { marketerCode, recordTuition, tell } from '@/lib/access/money';
import { T } from '@/content/access-text';
import type { Tier } from '@/lib/access/rules';

/**
 * Staff actions for access and Jua Foundation Scholarships. Reviewers: review, award, decline,
 * notes. Admins: everything (payments, pausing, settings, rounds, marketers, hub learners, roles).
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const REVIEW = new Set(['review_start', 'decide', 'note', 'rescore']);

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(b.action ?? '');
  const { user, denied } = await requireStaff(REVIEW.has(action) ? ['admin', 'reviewer'] : ['admin']);
  if (denied) return denied;
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const by = user.email ?? 'staff';
  const id = text(b.id, 40);
  const appRow = async () => {
    const { data } = await admin.from('scholarship_applications').select('*, course:courses(title, id), round:scholarship_rounds(*)').eq('id', id).maybeSingle();
    return data as (Record<string, unknown> & { id: string; user_id: string; course_id: string; status: string; tier_requested: Tier | null; tier_awarded: Tier | null; answers: Record<string, unknown>; voice_path: string | null; course: { title: string } | null; round: Round | null }) | null;
  };

  switch (action) {
    // ---------------------------------------------------------------- reviewing
    case 'review_start': {
      await admin.from('scholarship_applications').update({ status: 'under_review', updated_at: now }).eq('id', id).in('status', ['submitted', 'waitlisted']);
      return NextResponse.json({ ok: true });
    }
    case 'note': {
      const { error } = await admin.from('scholarship_applications').update({ reviewer_note: text(b.note, 2000) || null, updated_at: now }).eq('id', id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Note saved.' });
    }
    case 'rescore': {
      const app = await appRow();
      if (!app) return bad('Application not found.', 404);
      const score = await scoreApplication(admin, app);
      await admin.from('scholarship_applications').update({ score, updated_at: now }).eq('id', id);
      return NextResponse.json({ ok: true });
    }
    case 'decide': {
      const app = await appRow();
      if (!app) return bad('Application not found.', 404);
      if (!['submitted', 'under_review', 'waitlisted'].includes(app.status)) return bad('This application has already been decided.');
      const course = app.course?.title ?? 'your course';
      const note = text(b.note, 2000) || null;
      if (b.decision === 'decline') {
        await admin.from('scholarship_applications').update({ status: 'declined', reviewer_note: note ?? (app.reviewer_note as string | null) ?? null, decided_by: by, decided_at: now, updated_at: now }).eq('id', id);
        await tell(admin, app.user_id, 'Your Jua Foundation Scholarship application', `${T.declined}`, `/dashboard/access?course=${app.course_id}`);
        return NextResponse.json({ ok: true, message: 'Declined. The learner has been told kindly, with the payment options.' });
      }
      const tier = text(b.tier, 4) as Tier;
      if (!TIERS.includes(tier)) return bad('Choose a tier.');
      if (app.round) {
        const s = await slots(admin, app.round);
        if (!tierFree(s, tier)) return bad(tier === 'full' ? 'No Full Scholarships are left in this round. Choose a partial one, or decline.' : 'No Partial Scholarships are left in this round.');
      }
      const settings = await accessSettings(admin);
      const expires = new Date(Date.now() + settings.offer_accept_days * 86_400_000).toISOString();
      const { error } = await admin.from('scholarship_applications').update({ status: 'awarded', tier_awarded: tier, reviewer_note: note ?? (app.reviewer_note as string | null) ?? null, decided_by: by, decided_at: now, offer_expires_at: expires, updated_at: now }).eq('id', id).in('status', ['submitted', 'under_review', 'waitlisted']);
      if (error) return bad(error.message, 500);
      await tell(admin, app.user_id, 'You have been awarded a Jua Foundation Scholarship', `${T.awardTitle(tierShort(tier), course)} ${T.awardAccept(settings.offer_accept_days)}`, `/dashboard/access?course=${app.course_id}`);
      return NextResponse.json({ ok: true, message: `Awarded: ${tierName(tier)}. The learner has ${settings.offer_accept_days} days to accept.` });
    }

    // ---------------------------------------------------------------- keeping a scholarship
    case 'remind': {
      const app = await appRow();
      if (!app) return bad('Application not found.', 404);
      await tell(admin, app.user_id, 'We miss you at Jua', `Your ${tierName(app.tier_awarded)} for ${app.course?.title ?? 'your course'} needs you to keep learning every week. Open your course today: your progress is saved.`, '/dashboard/courses');
      return NextResponse.json({ ok: true, message: 'Reminder sent.' });
    }
    case 'pause':
    case 'resume': {
      const app = await appRow();
      if (!app) return bad('Application not found.', 404);
      if (action === 'pause') {
        if (app.status !== 'accepted') return bad('Only an accepted scholarship can be paused.');
        await admin.from('scholarship_applications').update({ status: 'paused', paused_at: now, updated_at: now }).eq('id', id);
        await tell(admin, app.user_id, 'Your scholarship is paused', T.paused, `/dashboard/access?course=${app.course_id}`);
        return NextResponse.json({ ok: true, message: 'Paused. The slot is free for another learner.' });
      }
      if (app.status !== 'paused') return bad('This scholarship is not paused.');
      if (app.round && app.tier_awarded && !tierFree(await slots(admin, app.round), app.tier_awarded)) return bad('No slot is free in this round to restart it.');
      await admin.from('scholarship_applications').update({ status: 'accepted', paused_at: null, updated_at: now }).eq('id', id);
      await tell(admin, app.user_id, 'Your scholarship is active again', 'Welcome back! Your Jua Foundation Scholarship is active again. Keep learning every week.', `/dashboard/access?course=${app.course_id}`);
      return NextResponse.json({ ok: true, message: 'Restarted.' });
    }

    // ---------------------------------------------------------------- payments
    case 'manual_confirm':
    case 'manual_reject': {
      const { data: m } = await admin.from('manual_payments').select('*').eq('id', id).maybeSingle();
      if (!m || m.status !== 'pending') return bad('This payment is no longer waiting.');
      if (action === 'manual_reject') {
        const note = text(b.note, 400) || 'We could not find this payment.';
        await admin.from('manual_payments').update({ status: 'rejected', note, reviewed_by: by, reviewed_at: now }).eq('id', id);
        await tell(admin, m.user_id, 'We could not confirm your payment', `${note} Please check the transaction code and send it again, or write to info@juainstitute.tech.`, `/dashboard/access?course=${m.course_id}`);
        return NextResponse.json({ ok: true, message: 'Rejected. The learner has been told.' });
      }
      const amount = Number(b.amount) > 0 ? Math.round(Number(b.amount) * 100) / 100 : Number(m.amount);
      const { data: claimed } = await admin.from('manual_payments').update({ status: 'confirmed', amount, reviewed_by: by, reviewed_at: now }).eq('id', id).eq('status', 'pending').select('id');
      if (!claimed?.length) return bad('Someone else confirmed it first.');
      const pay = await recordTuition(admin, { userId: m.user_id, courseId: m.course_id, amount, currency: m.currency, method: m.method === 'momo' ? 'MTN MoMo' : 'M-Pesa', reference: m.code, recordedBy: by }).catch((e: Error) => e);
      if (pay instanceof Error) {
        await admin.from('manual_payments').update({ status: 'pending' }).eq('id', id);
        return bad(pay.message, 500);
      }
      await admin.from('manual_payments').update({ payment_id: pay.id }).eq('id', id);
      return NextResponse.json({ ok: true, message: 'Confirmed. The receipt is ready and the weeks are open.' });
    }

    // ---------------------------------------------------------------- settings and rounds
    case 'settings': {
      const current = await accessSettings(admin);
      const value = cleanSettings({ ...current, ...((b.values ?? {}) as Record<string, unknown>) });
      const { error } = await admin.from('app_integrations').upsert({ key: 'access', value, updated_at: now });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Settings saved.' });
    }
    case 'round': {
      const row = { name: text(b.name, 120), opens_at: text(b.opens_at, 40), closes_at: text(b.closes_at, 40), cap_full: Math.max(0, Math.round(Number(b.cap_full) || 0)), cap_partial: Math.max(0, Math.round(Number(b.cap_partial) || 0)) };
      if (!row.name || !Date.parse(row.opens_at) || !Date.parse(row.closes_at)) return bad('Give the round a name, an opening date and a closing date.');
      const { error } = id ? await admin.from('scholarship_rounds').update(row).eq('id', id) : await admin.from('scholarship_rounds').insert(row);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Round saved.' });
    }

    // ---------------------------------------------------------------- marketers and commissions
    case 'marketer_add': {
      const name = text(b.name, 120);
      if (!name) return bad('Type the marketer’s name.');
      const { data, error } = await admin.from('marketers').insert({ name, phone: text(b.phone, 40) || null, email: text(b.email, 160) || null }).select('id').single();
      if (error) return bad(error.message, 500);
      const code = await marketerCode(admin, data.id, name);
      return NextResponse.json({ ok: true, message: `Added. Their referral code is ${code}.` });
    }
    case 'marketer_active': {
      await admin.from('marketers').update({ active: b.active === true }).eq('id', id);
      return NextResponse.json({ ok: true });
    }
    case 'commission_paid': {
      const month = text(b.month, 7);
      await admin.from('commissions').update({ paid: true }).eq('marketer_id', id).eq('month', month);
      return NextResponse.json({ ok: true, message: 'Marked as paid.' });
    }

    // ---------------------------------------------------------------- people
    case 'hub': {
      const { error } = await admin.from('platform_users').update({ hub_learner: b.value === true }).eq('id', id);
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: b.value === true ? 'Marked as a hub learner.' : 'No longer a hub learner.' });
    }
    case 'staff_add': {
      const email = text(b.email, 200).toLowerCase();
      const role = b.role === 'admin' ? 'admin' : 'reviewer';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('Type a valid email.');
      const { error } = await admin.from('staff_roles').upsert({ email, role });
      return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: `${email} is now a ${role}. They sign in at juainstitute.tech/review with this email.` });
    }
    case 'staff_remove': {
      await admin.from('staff_roles').delete().eq('email', text(b.email, 200).toLowerCase());
      return NextResponse.json({ ok: true });
    }
  }
  return bad('Unknown action.');
}

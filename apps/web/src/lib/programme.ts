import type { SupabaseClient } from '@supabase/supabase-js';
import { tryEmail, notify } from '@/lib/portal/core';
import { accessSettings, toUsd } from '@/lib/access';
import { afterPayment, useReferral as recordReferral } from '@/lib/access/money';
import { COHORT, SIGNATURE, TIERS, cleanProgrammeSettings, tierOf, type ProgrammeSettings, type Tier } from '@/content/programme';

/**
 * The Jua Programme after the application: places per tier, offers, admission, programme payments,
 * the learner's account and enrolments, and the emails (texts from the round-2 brief, A3).
 * Admitted learners study their chosen programmes on the cohort's weekly schedule (lib/access reads
 * the admitted application: week 1 opens on the cohort start date).
 */
type Db = SupabaseClient;
export const SITE_URL = 'https://juainstitute.tech';
export const offerUrl = (token: string) => `${SITE_URL}/apply/offer/${token}`;
export const letterUrl = (token: string) => `${SITE_URL}/apply/letter/${token}`;
export const LOGIN_URL = `${SITE_URL}/login`;
/** One-tap install of the Jua learning app (phone or computer); lessons opened there keep working offline. */
export const INSTALL_URL = 'https://elearn.juainstitute.tech/install';
const APP_LINE = `

Get the Jua app on your phone or computer (one tap, and your lessons keep working offline): ${INSTALL_URL}`;

export type ProgrammeApp = {
  id: string;
  cohort: string;
  token: string;
  name: string;
  email: string;
  phone: string | null;
  dob: string | null;
  country: string | null;
  district: string | null;
  attend: string | null;
  education: string | null;
  computer_skills: string | null;
  programmes: string[];
  /** Programmes the applicant said they would like to study (staff assign the final ones in `programmes`). */
  interests?: string[] | null;
  village?: string | null;
  occupation?: string | null;
  funding?: string | null;
  submitted_at?: string | null;
  agreements?: Record<string, unknown> | null;
  hours: string | null;
  weekly_ok: boolean | null;
  quick: Record<string, string>;
  points: number | null;
  suggested: string;
  requested: string;
  pay_plan: string | null;
  essay: string | null;
  voice_path: string | null;
  voice_seconds: number | null;
  pledge_name: string | null;
  heard: string | null;
  referral: string | null;
  flags: string[];
  admission: string | null;
  conditions: string[];
  conditions_met_at: string | null;
  guardian_path: string | null;
  status: string;
  award: Tier | null;
  verify_call: boolean;
  offer_expires_at: string | null;
  accepted_at: string | null;
  user_id: string | null;
  repeat_attempts: number;
  reminders: string[];
  note: string | null;
  decided_at: string | null;
  created_at: string;
};

export async function programmeSettings(admin: Db): Promise<ProgrammeSettings> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'programme').maybeSingle();
  return cleanProgrammeSettings(data?.value as Record<string, unknown> | null);
}

/** Places taken per tier: open offers and admitted learners (self-sponsored once they have paid). */
export async function placesUsed(admin: Db, cohort = COHORT.key) {
  const { data } = await admin.from('programme_applications').select('status, award').eq('cohort', cohort).in('status', ['offered', 'admitted']);
  const used: Record<Tier, number> = { full: 0, p80: 0, p50: 0, self: 0 };
  for (const r of data ?? []) if (r.award && r.award in used) used[r.award as Tier]++;
  return used;
}

const first = (name: string) => name.trim().split(/\s+/)[0] || 'there';
const sign = (text: string) => `${text}\n\n${SIGNATURE}`;

/** What is still owed and the next amount to pay, in US$. */
export async function dueOf(admin: Db, app: Pick<ProgrammeApp, 'id' | 'award' | 'requested' | 'pay_plan'>) {
  const tier: Tier = app.award ?? (app.requested === 'self' ? 'self' : 'full');
  const price = tierOf(tier)?.payUsd ?? 0;
  const { data } = await admin.from('programme_payments').select('amount_usd, status').eq('application_id', app.id);
  const paid = (data ?? []).filter((p) => p.status === 'confirmed').reduce((s, p) => s + Number(p.amount_usd), 0);
  const pending = (data ?? []).filter((p) => p.status === 'pending').length;
  const left = Math.max(0, Math.round((price - paid) * 100) / 100);
  const two = tier === 'self' && app.pay_plan === 'two';
  const next = left <= 0.01 ? 0 : two && paid < 24.99 ? Math.round((25 - paid) * 100) / 100 : left;
  return { tier, price, paid, left, next, pending, two };
}

// ------------------------------------------------------------------ emails (A3)

export const mail = {
  received: (a: ProgrammeApp, suggestion: string, group: string, follow: { linkedin?: string; channel?: string; hq?: string } = {}) => ({
    subject: "We've received your Jua application",
    text: sign(
      `Hi ${first(a.name)}, thank you for applying to the Jua Programme, ${COHORT.name} (${COHORT.datesLabel}). ${suggestion ? `Your suggested option is: ${suggestion}. This is not your final award.` : 'You applied for a Jua Foundation Scholarship.'} We'll review your full application and email your decision. Please don't submit another application: repeated applications lead to automatic disqualification. Shortlisted applicants for full scholarships may receive a short call from our team.${group ? `

The ${COHORT.name} Application Group: ${group}` : ''}${follow.linkedin ? `
Follow Jua Institute on LinkedIn: ${follow.linkedin}` : ''}${follow.channel ? `
Follow the Jua Institute General Community Channel: ${follow.channel}` : ''}${follow.hq ? `
Join the Jua Headquarters group: ${follow.hq}` : ''}`,
    ),
  }),
  // Not in the brief (see the summary): the email that carries the 6-digit code.
  code: (code: string) => ({
    subject: `Your Jua application code: ${code}`,
    text: sign(`Your code is ${code}. Type it on the application page to confirm your email. It works for 15 minutes.

If you did not ask for this code, you can ignore this email.`),
  }),
  full: (a: ProgrammeApp) => ({
    subject: "Congratulations! You've been awarded a Jua Foundation Full Scholarship",
    text: sign(
      `Hi ${first(a.name)}, congratulations! You've been admitted to the Jua Programme, ${COHORT.name}, with a Jua Foundation Full Scholarship: your programme fee of US$50 is fully covered. Your admission letter: ${letterUrl(a.token)}\n\nNext: accept your place within 3 days by clicking ${offerUrl(a.token)}, then join orientation from ${COHORT.orientationLabel}. The programme starts on ${COHORT.startsLabel}. This scholarship is a commitment: please attend your weekly class and complete your work. We're proud to have you.\n\nYour learner sign-in link: ${LOGIN_URL}${APP_LINE}`,
    ),
  }),
  partial: (a: ProgrammeApp, tier: 'p80' | 'p50', kes: string) => ({
    subject: `Congratulations! You've been awarded a Jua Foundation ${tier === 'p80' ? '80%' : '50%'} Scholarship`,
    text: sign(
      `Hi ${first(a.name)}, congratulations! You've been admitted to the Jua Programme, ${COHORT.name}, with a Jua Foundation ${tier === 'p80' ? '80%' : '50%'} Scholarship. You pay US$${tier === 'p80' ? 10 : 25} (about ${kes}), and we cover the rest. Your admission letter: ${letterUrl(a.token)}\n\nNext: accept your place and pay within 3 days at ${offerUrl(a.token)} by M-Pesa or MTN MoMo. Orientation runs ${COHORT.orientationLabel}, and the programme starts on ${COHORT.startsLabel}.\n\nYour learner sign-in link: ${LOGIN_URL}${APP_LINE}`,
    ),
  }),
  selfWelcome: (a: ProgrammeApp, two: boolean) => ({
    subject: `Welcome to the Jua Programme, ${COHORT.name}!`,
    text: sign(
      `Hi ${first(a.name)}, your payment has been received. Welcome to the Jua Programme! Your admission letter: ${letterUrl(a.token)}${two ? `\n\nYour second instalment of US$25 is due by ${COHORT.secondDueLabel}.` : ''}\n\nOrientation runs ${COHORT.orientationLabel}, and the programme starts on ${COHORT.startsLabel}. Your learner sign-in link: ${LOGIN_URL}${APP_LINE}`,
    ),
  }),
  conditional: (a: ProgrammeApp, conditions: string, by: string) => ({
    subject: 'One more step to complete your Jua admission',
    text: sign(`Hi ${first(a.name)}, you're nearly there! To complete your admission, please ${conditions} by ${by} at ${offerUrl(a.token)}`),
  }),
  waitlist: (a: ProgrammeApp, tier: string) => ({
    subject: 'Your Jua application: waiting list',
    text: sign(
      `Hi ${first(a.name)}, thank you for your application. Places for ${tier} are currently full, so you're on our waiting list for ${COHORT.name}. If a place opens before ${COHORT.startsLabel.replace(/ \d{4}$/, '')}, we'll contact you straight away. Otherwise, you'll be considered first for ${COHORT.nextCohort}.`,
    ),
  }),
  declined: (a: ProgrammeApp) => ({
    subject: 'Your Jua application',
    text: sign(
      `Hi ${first(a.name)}, thank you for applying to the Jua Programme. We received many strong applications and limited places, and we're not able to offer you a place in ${COHORT.name}. Please apply again for Cohort 2 (applications open in April 2027). We'd love to hear from you again.`,
    ),
  }),
  disqualified: (a: ProgrammeApp, reason: string) => ({
    subject: 'Your Jua application',
    text: sign(`Hi ${first(a.name)}, your application has been disqualified because ${reason}. As stated in our rules, this decision is final for ${COHORT.name}.`),
  }),
  reminder: (a: ProgrammeApp, kes: string) => ({
    subject: `Reminder: your second instalment is due ${COHORT.secondDueLabel}`,
    text: sign(
      `Hi ${first(a.name)}, a reminder that your second instalment of US$25 (about ${kes}) is due on ${COHORT.secondDueLabel}. Pay at ${offerUrl(a.token)}. After a 5-day grace period, platform access pauses until payment, and your progress is always kept.`,
    ),
  }),
  delay: (a: ProgrammeApp, by: string) => ({
    subject: 'Your Jua application: a short delay',
    text: sign(`Hi ${first(a.name)}, reviewing applications is taking us a little longer than planned. You'll hear from us by ${by}. Thank you for your patience.`),
  }),
  unfinished: (a: Pick<ProgrammeApp, 'name'>) => ({
    subject: 'Finish your Jua Programme application',
    text: sign(
      `Hi ${a.name ? first(a.name) : 'there'}, you started an application to the Jua Programme, ${COHORT.name}, but haven't sent it yet. Your answers so far are saved.

To continue, open ${SITE_URL}/apply#apply on the same phone or computer you used: your answers are kept there. Finish the form and press Send my application. Applications close on ${COHORT.closesLabel}.

If something got in your way, write to us at info@juainstitute.tech and we'll help.`,
    ),
  }),
  // Not in the brief (see the summary): the self-sponsored route's next step after applying.
  selfPay: (a: ProgrammeApp) => ({
    subject: 'Your Jua application: pay to confirm your place',
    text: sign(
      `Hi ${first(a.name)}, thank you for applying to the Jua Programme, ${COHORT.name} (${COHORT.datesLabel}). You are admitted as a self-sponsored learner. To confirm your place, pay ${a.pay_plan === 'two' ? 'your first instalment of US$25' : 'US$50'} at ${offerUrl(a.token)}. Your admission letter and platform access are given as soon as your payment is confirmed.`,
    ),
  }),
};

export const CONDITION_TEXT: Record<string, string> = {
  guardian: 'upload your guardian consent',
  hours: 'confirm you can give 5 hours a week',
};
export const conditionsText = (c: string[]) => c.map((k) => CONDITION_TEXT[k] ?? k).join(' and ');

export type EmailTemplate = { key: string; group: string; label: string; subject: string; text: string; note?: string };

/**
 * Ready-made emails for one applicant (Admin → Programme applications → an applicant → Email). The decision
 * emails are the same words Jua sends when staff decide, so the links (admission letter, accept and pay,
 * sign-in) are the right ones. Staff edit them before sending; [square brackets] mark what to fill in.
 */
export function emailTemplates(a: ProgrammeApp, kes: { p80: string; p50: string; second: string }): EmailTemplate[] {
  const hi = `Hi ${first(a.name)},`;
  const offerNote = a.status === 'offered' ? undefined : 'Their accept-and-pay link and admission letter work once you award them in Decision.';
  return [
    { key: 'full', group: 'Decisions', label: 'Offer: Full scholarship', ...mail.full(a), note: offerNote },
    { key: 'p80', group: 'Decisions', label: 'Offer: 80% scholarship', ...mail.partial(a, 'p80', kes.p80), note: offerNote },
    { key: 'p50', group: 'Decisions', label: 'Offer: 50% scholarship', ...mail.partial(a, 'p50', kes.p50), note: offerNote },
    { key: 'waitlist', group: 'Decisions', label: 'Waiting list', ...mail.waitlist(a, 'Jua Foundation Scholarships') },
    { key: 'declined', group: 'Decisions', label: 'Not successful', ...mail.declined(a) },
    { key: 'disqualified', group: 'Decisions', label: 'Disqualified', ...mail.disqualified(a, '[the reason]') },
    { key: 'self_pay', group: 'Admission and payment', label: 'Paying: pay to confirm your place', ...mail.selfPay(a) },
    { key: 'welcome', group: 'Admission and payment', label: 'Welcome and admission letter', ...mail.selfWelcome(a, a.pay_plan === 'two'), note: ['offered', 'admitted'].includes(a.status) && a.award ? undefined : 'The admission letter link works once they have been offered a place or admitted.' },
    { key: 'conditional', group: 'Admission and payment', label: 'One more step (condition)', ...mail.conditional(a, conditionsText(a.conditions?.length ? a.conditions : ['guardian']), '[date]') },
    { key: 'second', group: 'Admission and payment', label: 'Second instalment reminder', ...mail.reminder(a, kes.second) },
    {
      key: 'more_info', group: 'During review', label: 'Ask for more information',
      subject: 'Your Jua application: a question for you',
      text: sign(`${hi} thank you for applying to the Jua Programme, ${COHORT.name}. Before we decide, we need a little more information from you:

[write what you need]

Please reply to this email with your answer.`),
    },
    {
      key: 'call', group: 'During review', label: 'Invite to a short call',
      subject: 'Your Jua application: a short call',
      text: sign(`${hi} thank you for applying to the Jua Programme, ${COHORT.name}. We would like to have a short call with you (about 10 minutes) to get to know you and talk about your essay.

Please reply with two times that suit you in the next few days${a.phone ? `, and tell us if ${a.phone} is the best number to call` : ', and the best number to call'}.`),
    },
    { key: 'delay', group: 'During review', label: 'Decision delayed', ...mail.delay(a, '[date]') },
    { key: 'blank', group: 'Other', label: 'Blank email', subject: 'Your Jua application', text: sign(`${hi}

`) },
  ];
}

export async function send(to: string, m: { subject: string; text: string }) {
  await tryEmail(to, m.subject, m.text);
}

export async function kesOf(admin: Db, usd: number) {
  const s = await accessSettings(admin);
  return `KSh ${Math.round(usd * s.usd_to_kes).toLocaleString('en-GB')}`;
}

// ------------------------------------------------------------------ account and enrolments

/** The learner's Jua account (made the first time it is needed). */
export async function ensureAccount(admin: Db, app: ProgrammeApp): Promise<string | null> {
  if (app.user_id) return app.user_id;
  const email = app.email.toLowerCase();
  let userId: string | null = (await admin.from('platform_users').select('id').eq('email', email).maybeSingle()).data?.id ?? null;
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: app.name } });
    userId = data?.user?.id ?? null;
    if (!userId && error) {
      // Already signed up once (an auth user without a profile yet).
      for (let page = 1; page <= 20 && !userId; page++) {
        const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
        if (!list || list.users.length < 200) break;
      }
    }
    if (!userId) return null;
    const [firstName, ...rest] = app.name.trim().split(/\s+/);
    await admin.from('platform_users').upsert({ id: userId, email, first_name: firstName || 'there', last_name: rest.join(' '), education_level: app.education }, { onConflict: 'id', ignoreDuplicates: true });
    if (app.referral) await recordReferral(admin, userId, app.referral).catch(() => false);
  }
  await admin.from('programme_applications').update({ user_id: userId }).eq('id', app.id);
  app.user_id = userId;
  return userId;
}

/** Enrol the learner in the programmes staff assigned them, starting on the cohort's start date. */
export async function enrol(admin: Db, app: ProgrammeApp, userId: string) {
  if (!app.programmes?.length) return;
  const { data: courses } = await admin.from('courses').select('id, slug').in('slug', app.programmes);
  for (const c of courses ?? []) {
    const { data: firstNode } = await admin.from('curriculum_nodes').select('id').eq('course_id', c.id).neq('content_status', 'draft').order('sequence_order').limit(1).maybeSingle();
    await admin.from('enrollments').upsert({ user_id: userId, course_id: c.id, enrolled_at: COHORT.startsAt, last_viewed_node_id: firstNode?.id ?? null }, { onConflict: 'user_id,course_id' });
  }
}

/** Admitted: account, enrolments, status. */
export async function admit(admin: Db, app: ProgrammeApp) {
  const userId = await ensureAccount(admin, app);
  // Someone admitted is never left in the recycle bin from an earlier sign-up.
  if (userId) await admin.from('platform_users').update({ archived_at: null, archived_by: null }).eq('id', userId);
  if (userId) await enrol(admin, app, userId);
  const now = new Date().toISOString();
  await admin.from('programme_applications').update({ status: 'admitted', accepted_at: app.accepted_at ?? now, updated_at: now }).eq('id', app.id);
  if (userId) await notify(admin, userId, `Welcome to the Jua Programme, ${COHORT.name}`, `Your place is confirmed. Orientation runs ${COHORT.orientationLabel}, and your programmes open on ${COHORT.startsLabel}.`, '/dashboard').catch(() => undefined);
  return userId;
}

export async function loadApp(admin: Db, by: { id?: string; token?: string }) {
  const q = admin.from('programme_applications').select('*');
  const { data } = await (by.id ? q.eq('id', by.id) : q.eq('token', by.token ?? '')).maybeSingle();
  return data as ProgrammeApp | null;
}

/**
 * A payment is confirmed (by staff, or by Paystack): record it with a receipt, and admit the learner
 * if this was the payment that completes their admission.
 */
export async function confirmPayment(admin: Db, paymentId: string, by: string) {
  const now = new Date().toISOString();
  const { data: claimed } = await admin.from('programme_payments').update({ status: 'confirmed', decided_by: by, decided_at: now }).eq('id', paymentId).eq('status', 'pending').select('*').maybeSingle();
  if (!claimed) return { ok: false, message: 'This payment was already decided.' };
  const app = await loadApp(admin, { id: claimed.application_id });
  if (!app) return { ok: false, message: 'Application not found.' };
  // Staff confirm the money arrived: a payment within 5% of what was due (exchange rates move) counts as that amount.
  const d0 = await dueOf(admin, app);
  const amt = Number(claimed.amount_usd);
  const paidBefore = d0.paid - amt;
  const expected = Math.round((d0.two && paidBefore < 24.99 ? 25 - paidBefore : d0.price - paidBefore) * 100) / 100;
  if (expected > 0 && amt >= expected * 0.95 && amt < expected) await admin.from('programme_payments').update({ amount_usd: expected }).eq('id', claimed.id);
  const wasAdmitted = app.status === 'admitted';
  // Self-sponsored: the first payment admits. Scholars: paying their part admits (accepting the offer).
  const d1 = await dueOf(admin, app);
  const enough = d1.two ? d1.paid >= 24.99 : d1.left <= 0.01;
  if (!wasAdmitted && enough && ['awaiting_payment', 'offered', 'expired'].includes(app.status)) {
    if (app.status === 'awaiting_payment' || app.requested === 'self') {
      await admin.from('programme_applications').update({ award: 'self' }).eq('id', app.id);
      app.award = 'self';
    }
    await admit(admin, app);
  }
  // The receipt, in the learner's documents (one Jua fee: recorded against the first programme).
  const userId = app.user_id ?? (await ensureAccount(admin, app));
  if (userId) {
    const { data: course } = await admin.from('courses').select('id, title').in('slug', app.programmes?.length ? app.programmes : ['it-program']).limit(1).maybeSingle();
    if (course) {
      const { data: pay } = await admin
        .from('payments')
        .insert({ user_id: userId, course_id: course.id, description: `Jua Programme fee, ${COHORT.name}`, amount: claimed.amount, currency: claimed.currency, method: claimed.method === 'card' ? 'Card (Paystack)' : claimed.method === 'momo' ? 'MTN MoMo' : 'M-Pesa', reference: claimed.reference, recorded_by: by })
        .select('id')
        .single();
      if (pay) await afterPayment(admin, pay.id).catch(() => undefined);
    }
  }
  if (!wasAdmitted && enough && app.award === 'self') await send(app.email, mail.selfWelcome(app, d1.left > 0.01));
  return { ok: true, message: wasAdmitted ? 'Payment confirmed.' : enough ? 'Payment confirmed: the learner is admitted, and their account and programmes are ready.' : `Payment confirmed, but US$${d1.next} is still needed before admission.` };
}

/** Record a payment the payer reports (M-Pesa or MTN MoMo code), for staff to confirm. */
export async function reportPayment(admin: Db, app: ProgrammeApp, p: { amount: number; currency: 'KES' | 'USD' | 'RWF'; method: 'mpesa' | 'momo' | 'card'; reference: string }) {
  const s = await accessSettings(admin);
  return admin
    .from('programme_payments')
    .insert({ application_id: app.id, cohort: app.cohort, amount: p.amount, currency: p.currency, amount_usd: Math.round(toUsd(p.amount, p.currency, s) * 100) / 100, method: p.method, reference: p.reference })
    .select('id')
    .single();
}

// ------------------------------------------------------------------ the daily job

/** Offers not accepted (and not paid) in time go back to the pool; second-instalment reminders. */
export async function programmeDaily(admin: Db) {
  const now = Date.now();
  let expired = 0;
  let reminded = 0;
  const { data: offers } = await admin.from('programme_applications').select('id').eq('status', 'offered').lt('offer_expires_at', new Date(now).toISOString());
  for (const o of offers ?? []) {
    const { count } = await admin.from('programme_payments').select('id', { count: 'exact', head: true }).eq('application_id', o.id).neq('status', 'rejected');
    if (count) continue; // a payment is waiting for staff: keep the place
    await admin.from('programme_applications').update({ status: 'expired', updated_at: new Date().toISOString() }).eq('id', o.id).eq('status', 'offered');
    expired++;
  }
  // Second instalment: 7 days before and on the due date.
  const due = Date.parse(COHORT.secondDueAt);
  const which = now >= due - 7 * 86_400_000 && now < due - 6 * 86_400_000 ? 'week_before' : now >= due && now < due + 86_400_000 ? 'due_day' : null;
  if (which) {
    const { data: selfs } = await admin.from('programme_applications').select('*').eq('status', 'admitted').eq('award', 'self').eq('pay_plan', 'two');
    for (const a of (selfs ?? []) as ProgrammeApp[]) {
      if (a.reminders?.includes(which)) continue;
      const d = await dueOf(admin, a);
      if (d.left <= 0.01) continue;
      await send(a.email, mail.reminder(a, await kesOf(admin, d.left)));
      await admin.from('programme_applications').update({ reminders: [...(a.reminders ?? []), which] }).eq('id', a.id);
      reminded++;
    }
  }
  return { expired, reminded };
}

export const TIER_LIST = TIERS;

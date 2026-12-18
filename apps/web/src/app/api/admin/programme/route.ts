import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { COHORT, SCREEN, SUGGESTIONS, TIERS, cleanProgrammeSettings, tierOf } from '@/content/programme';
import { confirmPayment, enrol, ensureAccount, kesOf, loadApp, mail, placesUsed, programmeSettings, send, type ProgrammeApp } from '@/lib/programme';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const on = (v: unknown) => v === true || v === 'on' || v === 'true';
const REASONS: Record<string, string> = { repeat: 'a repeated application', unverified: 'information that could not be verified' };

/** Staff actions on Jua Programme applications (Admin → Programme applications). */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('admissions');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const by = user?.email ?? 'staff';

  if (b.action === 'settings') {
    const points: Record<string, Record<string, unknown>> = {};
    for (const q of SCREEN) points[q.key] = Object.fromEntries(q.a.map((a) => [a.v, b[`${q.key}.${a.v}`]]));
    const places = Object.fromEntries(TIERS.map((t) => [t.key, b[`places.${t.key}`]]));
    const current = await programmeSettings(admin);
    const value = cleanProgrammeSettings({ cohort_guidance_group_link: { ...current.cohort_guidance_group_link, [COHORT.key]: text(b.guidance_link, 300) }, points, places, full80_min: b.full80_min, p80_min: b.p80_min, p50_min: b.p50_min, age_min: b.age_min, age_max: b.age_max, accept_days: b.accept_days, grace_days: b.grace_days, linkedin_url: text(b.linkedin_url, 300), community_channel_url: text(b.community_channel_url, 300), hq_group_url: text(b.hq_group_url, 300) });
    if (text(b.guidance_link, 300) && !value.cohort_guidance_group_link[COHORT.key]) return bad('The guidance group link must be a WhatsApp link, like https://chat.whatsapp.com/…');
    if (text(b.linkedin_url, 300) && !value.linkedin_url) return bad('The LinkedIn link must be a LinkedIn address, like https://www.linkedin.com/company/…');
    if (text(b.community_channel_url, 300) && !value.community_channel_url) return bad('The community channel link must be a WhatsApp channel link, like https://whatsapp.com/channel/…');
    if (text(b.hq_group_url, 300) && !value.hq_group_url) return bad('The headquarters group link must be a WhatsApp link, like https://chat.whatsapp.com/…');
    if (!(value.full80_min >= value.p80_min && value.p80_min >= value.p50_min)) return bad('Thresholds must go down: Full or 80% ≥ 80% ≥ 50%.');
    const { error } = await admin.from('app_integrations').upsert({ key: 'programme', value, updated_at: now });
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Settings saved.' });
  }

  if (b.action === 'remind_unfinished') {
    // One applicant (id), or everyone who confirmed their email, hasn't sent, and wasn't reminded in the last 3 days.
    const id = text(b.id, 40);
    let q = admin.from('programme_applications').select('id, name, email, reminders').eq('cohort', COHORT.key).eq('status', 'draft').not('email_verified_at', 'is', null);
    if (id) q = q.eq('id', id);
    const { data, error } = await q.limit(1000);
    if (error) return bad(error.message, 500);
    const since = Date.now() - 3 * 86_400_000;
    const last = (r: string[] | null) => Math.max(0, ...(r ?? []).filter((x) => x.startsWith('unfinished:')).map((x) => Date.parse(x.slice(11)) || 0));
    const due = (data ?? []).filter((a) => id || last(a.reminders) < since);
    for (const a of due) {
      await send(a.email, mail.unfinished(a));
      await admin.from('programme_applications').update({ reminders: [...(a.reminders ?? []), `unfinished:${now}`] }).eq('id', a.id);
    }
    return NextResponse.json({ ok: true, message: due.length ? `Reminder sent to ${due.length} applicant(s).` : 'Nobody to remind: everyone was reminded in the last 3 days.' });
  }

  if (b.action === 'payment') {
    const id = text(b.payment_id, 40);
    if (b.decision === 'confirm') {
      const r = await confirmPayment(admin, id, by);
      return r.ok ? NextResponse.json({ ok: true, message: r.message }) : bad(r.message);
    }
    const { error } = await admin.from('programme_payments').update({ status: 'rejected', note: text(b.note, 300) || null, decided_by: by, decided_at: now }).eq('id', id).eq('status', 'pending');
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Payment marked as not received.' });
  }

  if (b.action === 'delay') {
    const until = text(b.until, 40);
    if (!until) return bad('Say by when they will hear from you.');
    const cutoff = new Date(Date.now() - 72 * 3_600_000).toISOString();
    const { data } = await admin.from('programme_applications').select('*').eq('cohort', COHORT.key).in('status', ['received', 'reviewing', 'shortlisted']).lt('created_at', cutoff);
    for (const a of (data ?? []) as ProgrammeApp[]) await send(a.email, mail.delay(a, until));
    return NextResponse.json({ ok: true, message: `Delay notice sent to ${(data ?? []).length} applicant(s) waiting more than 3 days.` });
  }

  const app = await loadApp(admin, { id: text(b.id, 40) });
  if (!app) return bad('Application not found.', 404);

  if (b.action === 'verify_call') {
    const { error } = await admin.from('programme_applications').update({ verify_call: on(b.verify_call), updated_at: now }).eq('id', app.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' });
  }

  if (b.action === 'programmes') {
    // Staff assign each applicant's programmes (applicants don't choose). Up to 2, live programmes only.
    const { data: live } = await admin.from('courses').select('slug').eq('status', 'live');
    const chosen = (live ?? []).map((c) => c.slug as string).filter((s) => on(b[`prog.${s}`]));
    if (chosen.length > 2) return bad('Choose at most 2 programmes.');
    const { error } = await admin.from('programme_applications').update({ programmes: chosen, updated_at: now }).eq('id', app.id);
    if (error) return bad(error.message, 500);
    // Already admitted: open the new programmes for them now (a programme taken away keeps its progress).
    if (app.status === 'admitted' && app.user_id) await enrol(admin, { ...app, programmes: chosen }, app.user_id);
    return NextResponse.json({ ok: true, message: chosen.length ? `Programmes saved: ${chosen.length}.` : 'Programmes cleared.' });
  }

  if (b.action !== 'decide') return bad('Unknown action.');
  const decision = text(b.decision, 20);
  const note = text(b.note, 1500) || null;
  const email = on(b.email);
  const base = { note, updated_at: now, verify_call: on(b.verify_call) };

  if (decision === 'note') {
    const { error } = await admin.from('programme_applications').update(base).eq('id', app.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Note saved.' });
  }
  // Staff can change any decision later (award someone declined or disqualified, or decline someone awarded).
  // Only an admitted learner keeps their award: they have paid or accepted, and their account is open.
  if (decision === 'reviewing' || decision === 'shortlisted') {
    if (app.status === 'admitted') return bad('This learner is already admitted.');
    const { error } = await admin.from('programme_applications').update({ ...base, status: decision }).eq('id', app.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true, message: 'Saved.' });
  }

  if (decision === 'full' || decision === 'p80' || decision === 'p50') {
    if (app.status === 'admitted') return bad('This learner is already admitted: their award stays as it is.');
    if (!app.programmes?.length) return bad('Assign their programmes first (above the decision), then award.');
    if (decision === 'full' && !on(b.verify_call)) return bad('Tick "Verification call done" before awarding a Full Scholarship.');
    const cfg = await programmeSettings(admin);
    const used = await placesUsed(admin);
    // Their own current offer of this award does not count against the places.
    const mine = app.status === 'offered' && app.award === decision ? 1 : 0;
    if (used[decision] - mine >= cfg.places[decision]) return bad(`All ${cfg.places[decision]} ${tierOf(decision)!.short} places are taken. Choose another award or the waiting list.`);
    const expires = new Date(Date.now() + cfg.accept_days * 86_400_000).toISOString();
    const { error } = await admin.from('programme_applications').update({ ...base, status: 'offered', award: decision, offer_expires_at: expires, decided_at: now }).eq('id', app.id);
    if (error) return bad(error.message, 500);
    app.award = decision;
    await ensureAccount(admin, app);
    if (email) await send(app.email, decision === 'full' ? mail.full(app) : mail.partial(app, decision, await kesOf(admin, tierOf(decision)!.payUsd)));
    return NextResponse.json({ ok: true, message: `${tierOf(decision)!.name} offered${email ? ' and emailed' : ''}. The offer is open for ${cfg.accept_days} days.` });
  }

  if (decision === 'waitlisted' || decision === 'declined' || decision === 'disqualified') {
    const reason = REASONS[text(b.reason, 20)];
    if (decision === 'disqualified' && !reason) return bad('Choose the reason for disqualifying.');
    const { error } = await admin.from('programme_applications').update({ ...base, status: decision, award: null, offer_expires_at: null, decided_at: now }).eq('id', app.id);
    if (error) return bad(error.message, 500);
    if (email) {
      const tierName = SUGGESTIONS[app.suggested as keyof typeof SUGGESTIONS]?.title ?? 'this option';
      await send(app.email, decision === 'waitlisted' ? mail.waitlist(app, tierName) : decision === 'declined' ? mail.declined(app) : mail.disqualified(app, reason!));
    }
    return NextResponse.json({ ok: true, message: `Saved${email ? ' and emailed' : ''}.${app.status === 'admitted' ? ' Their account and programmes stay open until you remove them in Enrolments.' : ''}` });
  }
  return bad('Choose a decision.');
}

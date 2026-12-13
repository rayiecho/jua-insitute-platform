import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { moveToBin } from '@/lib/recycle';
import type { Role } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { notify, receiptNo, tryEmail } from '@/lib/portal/core';
import { isPhoto, savePhoto } from '@/lib/portal/photos';
import { AID_KINDS, awardFor, feeSettings, type AidKind } from '@/lib/fees';
import { DOCS, OLD_KEY, SIGNATORIES_KEY, isSignature, signatories, type DocKind } from '@/lib/portal/signatory';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const done = (error: { message: string } | null, message = 'Saved.') => (error ? bad(error.message, 500) : NextResponse.json({ ok: true, message }));

/** Who may do each action. Not listed (signatures, resetting a learner's work): the super admin only. */
const ACTION_ROLE: Record<string, Role | Role[]> = {
  application: 'admissions',
  aid_decide: 'admissions',
  site_settings: 'communications',
  add_facilitator: 'learning',
  facilitator_photo: 'learning',
  facilitator_active: 'learning',
  facilitator_courses: 'learning',
  ai_hours: 'learning',
  complaint: 'learning',
  hide_post: 'learning',
  hide_reply: 'learning',
  review_project: 'learning',
  fee_settings: 'finance',
  payment: 'finance',
  void_payment: 'finance',
};

/** Staff actions for the student portal. */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { user, denied } = await requireAdmin(ACTION_ROLE[String(b.action)]);
  if (denied) return denied;
  const admin = createAdminClient();
  const id = text(b.id, 40);

  switch (b.action) {
    case 'application': {
      const status = text(b.status, 20);
      if (!['new', 'reviewing', 'interview', 'accepted', 'declined'].includes(status)) return bad('Choose a status.');
      return done((await admin.from('staff_applications').update({ status, note: text(b.note, 1500) || null }).eq('id', id)).error);
    }

    case 'site_settings': {
      // Public site switches (lib/site-settings.ts).
      const value = { show_stats: b.show_stats === 'on', show_team: b.show_team === 'on', show_intro_video: b.show_intro_video === 'on' };
      return done((await admin.from('app_integrations').upsert({ key: 'site', value, updated_at: new Date().toISOString() })).error, 'Saved. The public pages show the change straight away.');
    }

    case 'facilitator_courses': {
      // The programmes a facilitator teaches: they see only those learners on their dashboard.
      if (!id) return bad('Choose a facilitator.');
      const { data: live } = await admin.from('courses').select('id');
      const chosen = (live ?? []).map((c) => c.id as string).filter((c) => b[`course_${c}`] === 'on');
      const del = await admin.from('facilitator_courses').delete().eq('facilitator_id', id);
      if (del.error) return bad('Not saved. Has migration 0032 been run?', 500);
      if (chosen.length) {
        const { error } = await admin.from('facilitator_courses').insert(chosen.map((course_id) => ({ facilitator_id: id, course_id })));
        if (error) return bad(error.message, 500);
      }
      return NextResponse.json({ ok: true, message: chosen.length ? `Saved: ${chosen.length} programme${chosen.length === 1 ? '' : 's'}.` : 'Saved: no programmes, so they see only learners who book them.' });
    }

    case 'add_facilitator': {
      const email = text(b.email, 200).toLowerCase();
      const name = text(b.name, 120);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('A name and a working email are needed.');
      const { error } = await admin.from('facilitators').upsert({ email, name, role: text(b.role, 60) || 'Facilitator', subjects: text(b.subjects, 200) || null, location: text(b.location, 120) || null, active: true }, { onConflict: 'email' });
      if (error) return bad(error.message, 500);
      await tryEmail(email, 'Welcome to the Jua Institute team', `Hello ${name},\n\nYou have been added to Jua Institute as a ${text(b.role, 60) || 'Facilitator'}.\n\nSign in with this email address, then set the hours when learners can book you: https://admins.juainstitute.tech/admin/login`);
      return NextResponse.json({ ok: true, message: `${name} can now sign in at /facilitator.` });
    }
    case 'facilitator_photo': {
      if (!isPhoto(b.photo)) return bad('That picture is too big or not a photo.');
      return done((await savePhoto(admin, id, b.photo)).error);
    }
    case 'facilitator_active':
      return done((await admin.from('facilitators').update({ active: b.active === true }).eq('id', id)).error);
    case 'ai_hours': {
      const m = (v: unknown) => {
        const x = /^(\d{2}):(\d{2})$/.exec(text(v, 5));
        return x ? Number(x[1]) * 60 + Number(x[2]) : -1;
      };
      const from = m(b.from);
      const to = m(b.to);
      if (from < 0 || to <= from) return bad('The end time must be after the start time.');
      return done((await admin.from('app_integrations').upsert({ key: 'ai_booking', value: { enabled: b.enabled === 'on', from, to }, updated_at: new Date().toISOString() })).error);
    }

    case 'complaint': {
      const status = text(b.status, 20);
      if (!['open', 'in_progress', 'resolved'].includes(status)) return bad('Choose a status.');
      const response = text(b.response, 3000) || null;
      const { data, error } = await admin.from('complaints').update({ status, response, updated_at: new Date().toISOString() }).eq('id', id).select('user_id, subject').maybeSingle();
      if (data) await notify(admin, data.user_id, 'An answer to your message', data.subject, '/dashboard/support');
      return done(error, 'Saved. The learner has been told.');
    }

    case 'signatory_save': {
      // Someone who signs documents: name, title, signature and which documents.
      const name = text(b.name, 80);
      if (!name) return bad('Type the name as it should appear on documents.');
      if (!isSignature(b.signature)) return bad('Choose a picture of the signature (a clear photo or scan of it on white paper).');
      const signs = (Array.isArray(b.signs) ? b.signs : []).filter((k): k is DocKind => typeof k === 'string' && k in DOCS);
      const list = await signatories(admin);
      const sid = text(b.id, 40) || crypto.randomUUID();
      const person = { id: sid, name, title: text(b.title, 80) || 'Signatory', signature: b.signature, signs };
      const next = list.some((x) => x.id === sid) ? list.map((x) => (x.id === sid ? person : x)) : [...list, person];
      const { error } = await admin.from('app_integrations').upsert({ key: SIGNATORIES_KEY, value: { list: next }, updated_at: new Date().toISOString() });
      if (!error) await admin.from('app_integrations').delete().eq('key', OLD_KEY);
      return done(error, signs.length ? `Saved. ${name} now signs: ${signs.map((k) => DOCS[k]).join(', ')}.` : `Saved. Tick the documents ${name} signs.`);
    }
    case 'signatory_remove': {
      const next = (await signatories(admin)).filter((x) => x.id !== id);
      const { error } = await admin.from('app_integrations').upsert({ key: SIGNATORIES_KEY, value: { list: next }, updated_at: new Date().toISOString() });
      if (!error) await admin.from('app_integrations').delete().eq('key', OLD_KEY);
      return done(error, 'Removed from documents.');
    }

    case 'fee_settings': {
      // Tuition and stipends (lib/fees.ts). Amounts are whole numbers.
      const num = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));
      const value = { fee_usd: num(b.fee_usd, 10_000), usd_to_kes: num(b.usd_to_kes, 1000) || 130, partial_pct: num(b.partial_pct, 100), data_stipend_kes: num(b.data_stipend_kes, 1_000_000), full_stipend_kes: num(b.full_stipend_kes, 1_000_000), transport_kes: num(b.transport_kes, 1_000_000) };
      if (!value.fee_usd) return bad('Set the course fee.');
      return done((await admin.from('app_integrations').upsert({ key: 'fees', value, updated_at: new Date().toISOString() })).error, 'Saved. New awards use these amounts; awards already given keep theirs.');
    }
    case 'aid_decide': {
      // Award or decline a financial aid application, and tell the learner.
      const decision = text(b.decision, 10);
      const { data: app } = await admin.from('aid_applications').select('id, user_id, kind, status, course:courses(title)').eq('id', id).maybeSingle();
      if (!app) return bad('Application not found.', 404);
      const course = (Array.isArray(app.course) ? app.course[0] : (app.course as { title: string } | null))?.title ?? 'your course';
      const now = new Date().toISOString();
      if (decision === 'decline') {
        const { error } = await admin.from('aid_applications').update({ status: 'declined', note: text(b.note, 1000) || null, award: null, decided_by: user.email, decided_at: now, updated_at: now }).eq('id', id);
        if (!error) await notify(admin, app.user_id, 'Your financial aid application', `Your application for ${course} was not successful this time. Open Fees & financial aid to see your options.`, '/dashboard/fees');
        return done(error, 'Declined. The learner has been told.');
      }
      const kind = text(b.kind, 10) as AidKind;
      if (!(kind in AID_KINDS)) return bad('Choose what to award.');
      const award = awardFor(kind, await feeSettings(admin));
      const { error } = await admin.from('aid_applications').update({ status: 'awarded', kind, award, note: text(b.note, 1000) || null, decided_by: user.email, decided_at: now, updated_at: now }).eq('id', id);
      if (!error) await notify(admin, app.user_id, 'You have been awarded financial aid 🎉', `${AID_KINDS[kind].title} for ${course}. Open your award letter in Fees & financial aid.`, '/dashboard/fees');
      return done(error, `Awarded: ${AID_KINDS[kind].title}. The learner has been told and can open their award letter.`);
    }

    case 'review_project': {
      const status = text(b.status, 20);
      if (!['graded', 'needs_revision'].includes(status)) return bad('Choose a result.');
      const { data, error } = await admin
        .from('student_assignments_progress')
        .update({ grading_status: status, ai_feedback_report: text(b.feedback, 3000) || null, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('user_id, assignment:course_assignments(title)')
        .maybeSingle();
      if (error) return bad(error.message, 500);
      if (data) {
        const title = (Array.isArray(data.assignment) ? data.assignment[0] : data.assignment)?.title ?? 'Your project';
        await notify(admin, data.user_id, status === 'graded' ? `${title}: marked` : `${title}: one more try`, status === 'graded' ? 'Your project was reviewed. Open it to read the feedback.' : 'Your project needs a small change. Open it to read what to fix.', '/dashboard/assignments');
      }
      return done(null, 'Saved. The learner has been told.');
    }

    case 'hide_post':
      return done((await admin.from('community_posts').update({ hidden: b.hidden === true, reports: 0 }).eq('id', id)).error);
    case 'hide_reply':
      return done((await admin.from('community_replies').update({ hidden: b.hidden === true }).eq('id', id)).error);

    case 'payment': {
      const amount = Number(b.amount);
      const userId = text(b.user_id, 40);
      if (!(amount > 0)) return bad('Enter the amount paid.');
      const { data, error } = await admin
        .from('payments')
        .insert({ user_id: userId, course_id: text(b.course_id, 40) || null, description: text(b.description, 160) || 'Course fee', amount, currency: ['KES', 'USD', 'RWF'].includes(String(b.currency)) ? b.currency : 'KES', method: text(b.method, 40) || 'Cash', reference: text(b.reference, 80) || null, paid_on: text(b.paid_on, 10) || undefined, recorded_by: user.email })
        .select('receipt_no')
        .single();
      if (data) await notify(admin, userId, 'Payment received', `Receipt ${receiptNo(data.receipt_no)} is ready to download.`, '/dashboard/documents');
      return done(error, data ? `Saved. Receipt ${receiptNo(data.receipt_no)}.` : undefined);
    }
    case 'void_payment':
      return done((await admin.from('payments').update({ voided: true }).eq('id', id)).error);

    case 'reset': {
      // Clears a learner's work in one course, or in all. Their account, payments and profile stay.
      const userId = text(b.user_id, 40);
      const courseId = text(b.course_id, 40);
      if (!userId) return bad('Choose a learner.');
      let nodeIds: string[] | null = null;
      if (courseId) {
        const { data } = await admin.from('curriculum_nodes').select('id').eq('course_id', courseId);
        nodeIds = (data ?? []).map((n) => n.id);
        if (!nodeIds.length) return bad('This course has no lessons.');
      }
      let asg: string[] | null = null;
      if (nodeIds) asg = ((await admin.from('course_assignments').select('id').in('node_id', nodeIds)).data ?? []).map((a) => a.id);
      const { data: who } = await admin.from('platform_users').select('first_name, last_name, email').eq('id', userId).maybeSingle();
      const { data: crs } = courseId ? await admin.from('courses').select('title').eq('id', courseId).maybeSingle() : { data: null };
      // The learner's work goes to the recycle bin first, so a reset can be undone.
      const parts = ['lesson_completions', 'lesson_quiz_attempts', 'practice_results'].map((table) => ({ table, match: { user_id: userId }, ...(nodeIds ? { in: ['node_id', nodeIds] as [string, string[]] } : {}) }));
      if (!asg || asg.length) parts.push({ table: 'student_assignments_progress', match: { user_id: userId }, ...(asg ? { in: ['assignment_id', asg] as [string, string[]] } : {}) });
      const r = await moveToBin(admin, { area: 'Learning & support', label: `Progress reset: ${[who?.first_name, who?.last_name].filter(Boolean).join(' ') || who?.email || 'a learner'}, ${crs?.title ?? 'all programmes'}`, by: user.email ?? '', parts });
      if (!r.ok) return bad(r.error, 500);
      let docs = admin.from('issued_documents').delete().eq('user_id', userId).in('kind', ['transcript', 'certificate']);
      if (courseId) docs = docs.in('ref', [courseId, 'all']);
      await docs;
      let e = admin.from('enrollments').update({ last_viewed_node_id: null, last_viewed_at: null }).eq('user_id', userId);
      if (courseId) e = e.eq('course_id', courseId);
      await e;
      await notify(admin, userId, 'Your progress was reset', 'You can start again from the first lesson.', '/dashboard');
      return NextResponse.json({ ok: true, message: 'Reset.' });
    }
  }
  return bad('Unknown action.');
}

import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { ROLE_KEYS } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { archiveLearner, restoreFromBin } from '@/lib/recycle';
import { sendFromInbox } from '@/lib/email/outbox';
import { mediaBucket } from '@/lib/media';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Recycle bin: staff restore what they deleted; the super admin restores anything and deletes for good. */
export async function POST(request: Request) {
  const { user, access, denied } = await requireAdmin(ROLE_KEYS);
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { action?: string; id?: string; subject?: string; text?: string };
  const admin0 = createAdminClient();
  if (b.action === 'archive_unadmitted') {
    // Super admin: move every learner who is not admitted (and not staff) to the bin, in one go.
    if (!access.super) return bad('Only the super admin can do this.', 403);
    const [{ data: users }, { data: staff }, { data: facs }, { data: apps }] = await Promise.all([
      admin0.from('platform_users').select('id, email').is('archived_at', null),
      admin0.from('staff_members').select('email').eq('active', true),
      admin0.from('facilitators').select('email').eq('active', true),
      admin0.from('programme_applications').select('user_id').eq('status', 'admitted'),
    ]);
    const keep = new Set([user.email ?? '', ...(staff ?? []).map((s) => s.email), ...(facs ?? []).map((f) => f.email)].map((e) => e.toLowerCase()));
    const admitted = new Set((apps ?? []).map((a) => a.user_id));
    let moved = 0;
    for (const u of users ?? []) {
      if (keep.has((u.email ?? '').toLowerCase()) || admitted.has(u.id)) continue;
      const r = await archiveLearner(admin0, u.id, user.email ?? '');
      if (!r.ok) return bad(r.error ?? 'Not moved.', 500);
      moved++;
    }
    return NextResponse.json({ ok: true, message: `${moved} learner${moved === 1 ? '' : 's'} moved to the recycle bin.` });
  }
  if (b.action === 'archive_learner') {
    // Super admin: move one learner (a test account, someone who left) to the bin; restorable from there.
    if (!access.super) return bad('Only the super admin can do this.', 403);
    const uid = String(b.id ?? '');
    if (!/^[0-9a-f-]{36}$/i.test(uid)) return bad('Choose a learner.');
    const { data: u } = await admin0.from('platform_users').select('email').eq('id', uid).maybeSingle();
    if (!u) return bad('Not found.', 404);
    if ((u.email ?? '').toLowerCase() === (user.email ?? '').toLowerCase()) return bad('You cannot move your own account to the bin.');
    const r = await archiveLearner(admin0, uid, user.email ?? '');
    return r.ok ? NextResponse.json({ ok: true, message: 'Moved to the recycle bin. Restore it from Settings → Recycle bin if needed.' }) : bad(r.error ?? 'Not moved.', 500);
  }
  const id = String(b.id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad('Choose an item.');
  const admin = createAdminClient();
  const { data: item } = await admin.from('recycle_bin').select('id, deleted_by, r2_keys, restored_at, kind, ref_id, items').eq('id', id).maybeSingle();
  if (!item) return bad('Not found.', 404);
  if (!access.super && item.deleted_by !== user.email) return bad('Only the super admin can restore what someone else deleted.', 403);
  if (b.action === 'restore') {
    const r = await restoreFromBin(admin, id, user.email ?? '');
    return r.ok ? NextResponse.json({ ok: true, message: r.message }) : bad(r.message, 500);
  }
  if (b.action === 'email') {
    // An archived learner: write to them (for example, to apply for the cohort). Super admin only.
    if (!access.super || item.kind !== 'learner') return bad('Only the super admin can email learners from the bin.', 403);
    const to = ((item.items as { rows: { email?: string }[] }[])?.[0]?.rows?.[0]?.email ?? '').trim();
    const subject = String(b.subject ?? '').trim().slice(0, 200);
    const text = String(b.text ?? '').trim().slice(0, 10000);
    if (!to || !subject || text.length < 10) return bad('Write a subject and a message.');
    try {
      await sendFromInbox(admin, { to, subject, text, by: user.email ?? '' });
    } catch (e) {
      return bad(`Not sent: ${(e as Error).message}`, 502);
    }
    return NextResponse.json({ ok: true, message: `Sent to ${to}. It is in the Inbox too.` });
  }
  if (b.action === 'purge') {
    if (!access.super) return bad('Only the super admin can delete for good.', 403);
    if (item.kind === 'learner' && item.ref_id && !item.restored_at) {
      // The account and, through "on delete cascade", every row of theirs. Then their sign-in.
      const { error: e1 } = await admin.from('platform_users').delete().eq('id', item.ref_id);
      if (e1) return bad(`Not deleted: ${e1.message}`, 500);
      await admin.auth.admin.deleteUser(item.ref_id).catch(() => undefined);
    }
    if (!item.restored_at && item.r2_keys?.length) {
      const bucket = await mediaBucket();
      for (const k of item.r2_keys) await bucket?.delete(k).catch(() => undefined);
    }
    const { error } = await admin.from('recycle_bin').delete().eq('id', id);
    return error ? bad('Not deleted.', 500) : NextResponse.json({ ok: true, message: 'Deleted for good.' });
  }
  return bad('Unknown action.');
}

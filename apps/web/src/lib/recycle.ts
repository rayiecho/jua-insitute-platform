import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The recycle bin (migration 0033). Staff deletes go through moveToBin: the rows are copied into
 * recycle_bin first, then deleted. Restoring puts the same rows back. Only the super admin
 * deletes for good (and only then are media files removed from storage).
 */
type Part = { table: string; match: Record<string, string | number | boolean>; in?: [string, (string | number)[]] };

export async function moveToBin(admin: SupabaseClient, o: { area: string; label: string; by: string; parts: Part[]; r2Keys?: string[] }): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const items: { table: string; rows: Record<string, unknown>[] }[] = [];
  for (const p of o.parts) {
    let q = admin.from(p.table).select('*');
    for (const [k, v] of Object.entries(p.match)) q = q.eq(k, v);
    if (p.in) q = q.in(p.in[0], p.in[1]);
    const { data, error } = await q.limit(20000);
    if (error) return { ok: false, error: 'Not deleted: please try again.' };
    if (data?.length) items.push({ table: p.table, rows: data });
  }
  const count = items.reduce((n, i) => n + i.rows.length, 0);
  if (!count) return { ok: true, count: 0 };
  const { error: binError } = await admin.from('recycle_bin').insert({ area: o.area, label: o.label.slice(0, 300), items, r2_keys: o.r2Keys ?? [], deleted_by: o.by });
  if (binError) return { ok: false, error: 'Not deleted: the recycle bin is not set up yet (migration 0033).' };
  // Children first would break restore order; delete in reverse so foreign keys are respected.
  for (const p of [...o.parts].reverse()) {
    let q = admin.from(p.table).delete();
    for (const [k, v] of Object.entries(p.match)) q = q.eq(k, v);
    if (p.in) q = q.in(p.in[0], p.in[1]);
    const { error } = await q;
    if (error) return { ok: false, error: 'Not deleted: please try again.' };
  }
  return { ok: true, count };
}

/** Put a binned item back, in the order it was saved (parents before children). */
export async function restoreFromBin(admin: SupabaseClient, id: string, by: string): Promise<{ ok: boolean; message: string }> {
  const { data: item } = await admin.from('recycle_bin').select('*').eq('id', id).is('restored_at', null).maybeSingle();
  if (!item) return { ok: false, message: 'Not found, or already restored.' };
  if (item.kind === 'learner') {
    // An archived learner: nothing was deleted, so restoring only clears the mark.
    await admin.from('platform_users').update({ archived_at: null, archived_by: null }).eq('id', item.ref_id);
    await admin.from('recycle_bin').update({ restored_at: new Date().toISOString(), restored_by: by }).eq('id', id);
    return { ok: true, message: 'Learner restored (they still need admission to open the learning app).' };
  }
  for (const part of item.items as { table: string; rows: Record<string, unknown>[] }[]) {
    for (let i = 0; i < part.rows.length; i += 500) {
      const { error } = await admin.from(part.table).upsert(part.rows.slice(i, i + 500));
      if (error) return { ok: false, message: `Could not restore: ${error.message}` };
    }
  }
  await admin.from('recycle_bin').update({ restored_at: new Date().toISOString(), restored_by: by }).eq('id', id);
  return { ok: true, message: 'Restored.' };
}

/**
 * Move a whole learner to the recycle bin (migration 0036): nothing is deleted. They are marked as
 * archived, hidden from staff lists, and (not being admitted) have no access to learning. The bin
 * item says who they are and what they did, so the super admin can decide: email, restore, or delete.
 */
export async function archiveLearner(admin: SupabaseClient, userId: string, by: string): Promise<{ ok: boolean; label?: string; error?: string }> {
  const { data: u } = await admin.from('platform_users').select('id, email, first_name, last_name, created_at, archived_at').eq('id', userId).maybeSingle();
  if (!u) return { ok: false, error: 'Learner not found.' };
  if (u.archived_at) return { ok: true, label: 'already in the bin' };
  const [{ data: enr }, { count: lessons }, { data: apps }] = await Promise.all([
    admin.from('enrollments').select('course:courses(title)').eq('user_id', userId),
    admin.from('lesson_completions').select('user_id', { count: 'exact', head: true }).eq('user_id', userId),
    admin.from('programme_applications').select('status').or(`user_id.eq.${userId},email.eq.${(u.email ?? '').toLowerCase()}`).limit(1),
  ]);
  const titles = (enr ?? []).map((e) => (Array.isArray(e.course) ? e.course[0] : e.course) as { title: string } | null).map((c) => c?.title).filter(Boolean);
  const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || 'No name';
  const label = `${name} · ${u.email}`;
  const summary = { email: u.email, name, joined: u.created_at, programmes: titles, lessonsDone: lessons ?? 0, application: apps?.[0]?.status ?? null };
  const { error } = await admin.from('recycle_bin').insert({ kind: 'learner', ref_id: userId, area: 'Learners', label, items: [{ table: 'summary', rows: [summary] }], deleted_by: by });
  if (error) return { ok: false, error: 'Not moved: run migration 0036 first.' };
  await admin.from('platform_users').update({ archived_at: new Date().toISOString(), archived_by: by }).eq('id', userId);
  return { ok: true, label };
}

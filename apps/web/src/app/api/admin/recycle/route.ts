import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { ROLE_KEYS } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { restoreFromBin } from '@/lib/recycle';
import { mediaBucket } from '@/lib/media';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Recycle bin: staff restore what they deleted; the super admin restores anything and deletes for good. */
export async function POST(request: Request) {
  const { user, access, denied } = await requireAdmin(ROLE_KEYS);
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { action?: string; id?: string };
  const id = String(b.id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad('Choose an item.');
  const admin = createAdminClient();
  const { data: item } = await admin.from('recycle_bin').select('id, deleted_by, r2_keys, restored_at').eq('id', id).maybeSingle();
  if (!item) return bad('Not found.', 404);
  if (!access.super && item.deleted_by !== user.email) return bad('Only the super admin can restore what someone else deleted.', 403);
  if (b.action === 'restore') {
    const r = await restoreFromBin(admin, id, user.email ?? '');
    return r.ok ? NextResponse.json({ ok: true, message: r.message }) : bad(r.message, 500);
  }
  if (b.action === 'purge') {
    if (!access.super) return bad('Only the super admin can delete for good.', 403);
    if (!item.restored_at && item.r2_keys?.length) {
      const bucket = await mediaBucket();
      for (const k of item.r2_keys) await bucket?.delete(k).catch(() => undefined);
    }
    const { error } = await admin.from('recycle_bin').delete().eq('id', id);
    return error ? bad('Not deleted.', 500) : NextResponse.json({ ok: true, message: 'Deleted for good.' });
  }
  return bad('Unknown action.');
}

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

/** Staff review, many lessons at once: approve (reviewed) or take back (draft) a list of lessons. */
export async function PATCH(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const { ids, status } = (await request.json().catch(() => ({}))) as { ids?: unknown; status?: string };
  if (!['draft', 'reviewed'].includes(status ?? '')) return NextResponse.json({ error: 'status must be draft or reviewed' }, { status: 400 });
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every((i) => typeof i === 'string')) {
    return NextResponse.json({ error: 'Choose at least one lesson.' }, { status: 400 });
  }

  const { data, error } = await createAdminClient().from('curriculum_nodes').update({ content_status: status }).in('id', ids).select('id');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, changed: data?.length ?? 0 });
}

import { NextResponse } from 'next/server';
import { moveToBin } from '@/lib/recycle';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/guards';

// No access control yet — same posture as the rest of /admin (see
// apps/web/src/app/admin/layout.tsx). Add real admin-role gating before
// this is reachable by anyone other than the person who knows the URL.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, denied } = await requireAdmin('content');
  if (denied) return denied;

  const { id } = await params;
  const supabase = createAdminClient();
  const { data: q } = await supabase.from('quiz_questions').select('*').eq('id', id).maybeSingle();
  const text = String((q as Record<string, unknown> | null)?.question ?? (q as Record<string, unknown> | null)?.prompt ?? '').slice(0, 120);
  const r = await moveToBin(supabase, { area: 'Content', label: `Quiz question${text ? `: ${text}` : ''}`, by: user.email ?? '', parts: [{ table: 'quiz_questions', match: { id } }] });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { moveToBin } from '@/lib/recycle';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { DEFAULT_SETTINGS, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/finance';

/** Staff: record money in or out (POST), remove an entry (DELETE ?id=), or save the rates and fee (PUT). */
export async function POST(request: Request) {
  const { user, denied } = await requireAdmin('finance');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = b.kind === 'income' ? 'income' : b.kind === 'expense' ? 'expense' : null;
  const amount = Number(b.amount);
  const category = String(b.category ?? '');
  const allowed = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!kind || !allowed.includes(category)) return NextResponse.json({ error: 'Choose money in or out, and a category.' }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: 'Enter an amount above zero.' }, { status: 400 });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(b.occurred_on)) ? String(b.occurred_on) : new Date().toISOString().slice(0, 10);

  const { error } = await createAdminClient()
    .from('finance_entries')
    .insert({
      kind,
      category,
      amount: Math.round(amount * 100) / 100,
      currency: ['KES', 'USD', 'RWF'].includes(String(b.currency)) ? b.currency : 'KES',
      occurred_on: date,
      repeats: b.repeats === 'monthly' ? 'monthly' : 'none',
      note: b.note ? String(b.note).slice(0, 300) : null,
      created_by: user.email,
    });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { user, denied } = await requireAdmin('finance');
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
  const admin = createAdminClient();
  const { data: row } = await admin.from('finance_entries').select('*').eq('id', id).maybeSingle();
  const r = await moveToBin(admin, { area: 'Finance', label: `Finance entry: ${String((row as Record<string, unknown> | null)?.label ?? (row as Record<string, unknown> | null)?.description ?? (row as Record<string, unknown> | null)?.name ?? id)}`, by: user.email ?? '', parts: [{ table: 'finance_entries', match: { id } }] });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** A monthly item that has stopped (e.g. moved hub): it keeps counting in past months only. */
export async function PATCH(request: Request) {
  const { denied } = await requireAdmin('finance');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as { id?: string; ends_on?: string };
  if (!b.id || !/^\d{4}-\d{2}-\d{2}$/.test(b.ends_on ?? '')) return NextResponse.json({ error: 'id and ends_on are required' }, { status: 400 });
  const { error } = await createAdminClient().from('finance_entries').update({ ends_on: b.ends_on }).eq('id', b.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PUT(request: Request) {
  const { denied } = await requireAdmin('finance');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const num = (v: unknown, fallback: number) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : fallback);
  const value = {
    usdToKes: num(b.usdToKes, DEFAULT_SETTINGS.usdToKes),
    rwfToKes: num(b.rwfToKes, DEFAULT_SETTINGS.rwfToKes),
    feePerLearnerMonth: num(b.feePerLearnerMonth, DEFAULT_SETTINGS.feePerLearnerMonth),
  };
  const { error } = await createAdminClient().from('app_integrations').upsert({ key: 'finance', value, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, settings: value });
}

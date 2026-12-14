import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { asSentence, maintenanceWindows, saveWindows, windowLabel } from '@/lib/maintenance';
import { notifyMany, programmeLearners } from '@/lib/portal/core';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Maintenance windows: add, remove, and tell learners (bell + pop-up). Super admin and Learning & support. */
export async function POST(request: Request) {
  const { denied } = await requireAdmin('learning');
  if (denied) return denied;
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  const windows = await maintenanceWindows(admin);
  if (b.action === 'add') {
    // Date and times are Kenya time (UTC+3, no daylight saving).
    const day = text(b.day, 10), from = text(b.from, 5), to = text(b.to, 5);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) return bad('Choose the day, and the start and end times.');
    const start = new Date(`${day}T${from}:00+03:00`), end = new Date(`${day}T${to}:00+03:00`);
    if (!(end > start)) return bad('The end must be after the start.');
    windows.push({ id: crypto.randomUUID(), start: start.toISOString(), end: end.toISOString(), note: text(b.note, 300) });
    const { error } = await saveWindows(admin, windows);
    return error ? bad('Not saved.', 500) : NextResponse.json({ ok: true, message: 'Saved. Learners see a notice from 36 hours before.' });
  }
  const w = windows.find((x) => x.id === text(b.id, 40));
  if (!w) return bad('Window not found.', 404);
  if (b.action === 'remove') {
    const { error } = await saveWindows(admin, windows.filter((x) => x.id !== w.id));
    return error ? bad('Not saved.', 500) : NextResponse.json({ ok: true, message: 'Removed.' });
  }
  if (b.action === 'announce') {
    const ids = await programmeLearners(admin, null);
    if (ids.length) await notifyMany(admin, ids, 'Planned update', `${windowLabel(w)}: some things may be briefly unavailable. Lessons you have opened before keep working.${w.note ? ` ${asSentence(w.note)}` : ''}`, '/dashboard');
    w.announced = true;
    await saveWindows(admin, windows);
    return NextResponse.json({ ok: true, message: `Told ${ids.length} learner${ids.length === 1 ? '' : 's'} (notification and pop-up).` });
  }
  return bad('Unknown action.');
}

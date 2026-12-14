import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Planned maintenance windows (Admin -> Settings -> Maintenance): times when a provider (for example
 * Supabase) has announced work. Learners see a notice beforehand, the timetable warns about clashes,
 * and staff can tell learners in one click. Stored in app_integrations, key 'maintenance'.
 */
export type Window = { id: string; start: string; end: string; note: string; announced?: boolean };

export async function maintenanceWindows(admin: SupabaseClient): Promise<Window[]> {
  const { data } = await admin.from('app_integrations').select('value').eq('key', 'maintenance').maybeSingle();
  const list = ((data?.value as { windows?: Window[] } | null)?.windows ?? []).filter((w) => w && w.start && w.end);
  return list.sort((a, b) => a.start.localeCompare(b.start));
}

export async function saveWindows(admin: SupabaseClient, windows: Window[]) {
  // Past windows are dropped after a week.
  const keep = windows.filter((w) => Date.parse(w.end) > Date.now() - 7 * 86_400_000);
  return admin.from('app_integrations').upsert({ key: 'maintenance', value: { windows: keep }, updated_at: new Date().toISOString() });
}

/** The window happening now, or starting within 36 hours. */
export const upcoming = (windows: Window[], now = Date.now()) => windows.find((w) => Date.parse(w.end) > now && Date.parse(w.start) < now + 36 * 3_600_000) ?? null;

export const kenyaTime = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-GB', { ...o, timeZone: 'Africa/Nairobi' });
export const windowLabel = (w: Window) => `${kenyaTime(w.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${kenyaTime(w.start, { hour: '2-digit', minute: '2-digit' })}–${kenyaTime(w.end, { hour: '2-digit', minute: '2-digit' })} (Kenya time)`;

/** The note as a sentence (ends with a full stop), or nothing. */
export const asSentence = (note: string) => (note ? (/[.!?]$/.test(note.trim()) ? note.trim() : `${note.trim()}.`) : '');

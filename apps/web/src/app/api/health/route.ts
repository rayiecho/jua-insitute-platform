import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { asSentence, maintenanceWindows, upcoming, windowLabel } from '@/lib/maintenance';

export const dynamic = 'force-dynamic';

/** Is the database answering, and is maintenance planned soon? Used by the learner app's notice and the error page. */
export async function GET() {
  const admin = createAdminClient();
  const t = Date.now();
  let db = true;
  let notice: { label: string; note: string; now: boolean } | null = null;
  try {
    const w = upcoming(await Promise.race([maintenanceWindows(admin), new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), 4000))]));
    if (w) notice = { label: windowLabel(w), note: asSentence(w.note), now: Date.parse(w.start) <= t };
    const { error } = await Promise.race([admin.from('courses').select('id').limit(1), new Promise<{ error: Error }>((ok) => setTimeout(() => ok({ error: new Error('slow') }), 4000))]);
    if (error) db = false;
  } catch {
    db = false;
  }
  return NextResponse.json({ db, notice, ms: Date.now() - t }, { headers: { 'cache-control': 'no-store' } });
}

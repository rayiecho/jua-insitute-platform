import { NextResponse } from 'next/server';
import { runBackup } from '@/lib/backup';
import { internalAllowed } from '@/lib/db/internal';

/** Every night (apps/cron-worker, 01:00 UTC): a full copy of the database into the private file store (lib/backup.ts). */
export async function GET(request: Request) {
  // The nightly job (CRON_SECRET), or Jua's own tools (JUA_INTERNAL_KEY) for a backup on demand.
  const cron = Boolean(process.env.CRON_SECRET) && request.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`;
  if (!cron && !(await internalAllowed(request))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await runBackup()) });
  } catch (e) {
    console.error('backup failed', e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

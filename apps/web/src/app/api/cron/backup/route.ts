import { NextResponse } from 'next/server';
import { runBackup } from '@/lib/backup';

/** Every night (apps/cron-worker, 01:00 UTC): a full copy of the database into the private file store (lib/backup.ts). */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await runBackup()) });
  } catch (e) {
    console.error('backup failed', e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

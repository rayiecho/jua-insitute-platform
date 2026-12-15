import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { bookingReminders } from '@/lib/portal/reminders';

/** Every hour (apps/cron-worker): booking reminders a day before and about an hour before. */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const reminders = await bookingReminders(createAdminClient()).catch((e) => ({ error: (e as Error).message }));
  return NextResponse.json({ ok: true, reminders });
}

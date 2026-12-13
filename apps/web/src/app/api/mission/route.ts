import { NextResponse } from 'next/server';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { tryEmail } from '@/lib/portal/core';
import { INBOX_ADDRESS } from '@/lib/email/send';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** The learner's mission workspace (autosaved) and requests to the mentor and coach pool. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const admin = createAdminClient();
  const [{ data: ws }, { data: requests }] = await Promise.all([
    admin.from('mission_workspaces').select('data, updated_at').eq('user_id', user.id).maybeSingle(),
    admin.from('mentor_requests').select('id, kind, topic, message, status, matched_with, created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
  ]);
  return NextResponse.json({ ok: true, data: ws?.data ?? {}, updated_at: ws?.updated_at ?? null, requests: requests ?? [] });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();
  if (b.action === 'save') {
    const data = b.data && typeof b.data === 'object' ? b.data : {};
    if (JSON.stringify(data).length > 200_000) return bad('That is too long to save.');
    const { error } = await admin.from('mission_workspaces').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
    return error ? bad('Not saved: check your connection.', 500) : NextResponse.json({ ok: true });
  }
  if (b.action === 'request') {
    if (await rateLimited(request, 'mentor-request', 5, 60 * 60_000)) return bad('Too many requests. Please wait a while.', 429);
    const kind = b.kind === 'coach' ? 'coach' : 'mentor';
    const topic = text(b.topic, 120);
    const message = text(b.message, 2000);
    if (!topic || message.length < 20) return bad('Say what you need help with, in a few sentences.');
    const { error } = await admin.from('mentor_requests').insert({ user_id: user.id, kind, topic, message });
    if (error) return bad('Not sent: please try again.', 500);
    await tryEmail(INBOX_ADDRESS, `New ${kind} request: ${topic}`, `${user.email} asked for a ${kind}.\n\nTopic: ${topic}\n\n${message}\n\nMatch them in Admin → Mentors & coaches.`);
    return NextResponse.json({ ok: true, message: `Sent. We will connect you with a ${kind} from our pool and tell you by email.` });
  }
  return bad('Unknown action.');
}

import { NextResponse } from 'next/server';
import { cleanTutorSettings } from '@/lib/tutor';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, rateLimited } from '@/lib/auth/guards';
import { staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';
import { cleanVoiceSettings, isCvLang, kenyaDay } from '@/lib/voice';

/**
 * "Give Your Voice" self-reports, hub confirmations and voice settings.
 *   learner:            { action: 'report', language, recorded, validated, sentences, at_hub }
 *                       { action: 'remove', id }               (own report, same day)
 *   facilitator/admin:  { action: 'confirm', id }              (a hub report from today)
 *   admin:              { action: 'settings', ...VoiceSettings }
 *                       { action: 'tutor', weekly_minutes, at_once }   (the weekly AI tutor, lib/tutor.ts)
 * Reports are for recognition only: nothing here affects access, grades or scholarships.
 */
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const count = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 1000) : 0;
};

async function canConfirm(admin: ReturnType<typeof createAdminClient>, email: string | null | undefined) {
  if (!email) return false;
  if (has(await staffAccess(email), ['learning', 'content'])) return true;
  const { data } = await admin.from('facilitators').select('id').eq('email', email.toLowerCase()).eq('active', true).maybeSingle();
  return !!data;
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return bad('Please sign in.', 401);
  if (await rateLimited(request, 'voice', 30, 10 * 60_000)) return bad('Too many requests. Try again in a few minutes.', 429);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();

  if (b.action === 'report') {
    if (!isCvLang(b.language)) return bad('Choose a language.');
    const row = { recorded: count(b.recorded), validated: count(b.validated), sentences: count(b.sentences) };
    if (row.recorded + row.validated + row.sentences === 0) return bad('Tell us roughly how many you did.');
    const { error } = await admin.from('voice_contributions').upsert(
      { user_id: user.id, day: kenyaDay(), language: b.language, ...row, at_hub: b.at_hub === true || b.at_hub === 'on' },
      { onConflict: 'user_id,day,language' },
    );
    if (error) return bad('We could not save that. Please try again.', 500);
    return NextResponse.json({ ok: true, message: 'Asante! Thank you for giving your voice.' });
  }

  if (b.action === 'remove') {
    const { error } = await admin.from('voice_contributions').delete().eq('id', String(b.id ?? '')).eq('user_id', user.id).eq('day', kenyaDay());
    if (error) return bad('We could not remove that.', 500);
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'confirm') {
    if (!(await canConfirm(admin, user.email))) return bad('Only hub facilitators can confirm.', 403);
    const { error } = await admin
      .from('voice_contributions')
      .update({ confirmed_by: (user.email ?? '').toLowerCase(), confirmed_at: new Date().toISOString() })
      .eq('id', String(b.id ?? ''))
      .eq('at_hub', true);
    if (error) return bad('We could not confirm that.', 500);
    return NextResponse.json({ ok: true, message: 'Confirmed.' });
  }

  if (b.action === 'settings') {
    if (!has(await staffAccess(user.email), 'content')) return bad('Not authorized.', 403);
    const value = cleanVoiceSettings({
      ...b,
      daily_stt_seconds: Number(b.daily_stt_minutes ?? 0) * 60,
      short_replies: b.short_replies === true || b.short_replies === 'on',
      cached_phrases: b.cached_phrases === true || b.cached_phrases === 'on',
    });
    const { error } = await admin.from('app_integrations').upsert({ key: 'voice', value, updated_at: new Date().toISOString() });
    if (error) return bad('We could not save the settings.', 500);
    return NextResponse.json({ ok: true, message: 'Voice settings saved. The live tutor uses them from its next class.' });
  }

  if (b.action === 'tutor') {
    if (!has(await staffAccess(user.email), 'content')) return bad('Not authorized.', 403);
    const value = cleanTutorSettings(b);
    const { error } = await admin.from('app_integrations').upsert({ key: 'tutor', value, updated_at: new Date().toISOString() });
    if (error) return bad('We could not save the settings.', 500);
    return NextResponse.json({ ok: true, message: `Saved: ${value.weekly_minutes} minutes a week, ${value.at_once} sessions at once.` });
  }

  return bad('Unknown action.');
}

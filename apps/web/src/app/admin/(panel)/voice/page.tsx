import { createAdminClient } from '@/lib/supabase/admin';
import { assertAdminPage } from '@/lib/auth/guards';
import { PageHeader } from '@/components/admin/ui';
import { ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { CV_LANGS, voiceSettings } from '@/lib/voice';
import { tutorSettings } from '@/lib/tutor';
import { sessionSettings, summarise, type UsageRow } from '@/lib/voiceCost';
import { CohortCost } from '@/components/admin/CohortCost';
import { officeHourSettings } from '@/lib/live/officeHours';
import { programmeSettings } from '@/lib/programme';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Voice · Jua admin' };

const usd = (n: number) => `$${n.toFixed(n < 0.1 ? 3 : 2)}`;

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{label}</p>
      <p className="mt-2 font-serif text-[1.7rem] font-semibold leading-none text-ink">{value}</p>
      {sub && <p className="mt-2 text-xs text-ink/55">{sub}</p>}
    </div>
  );
}

/** Give Your Voice (Common Voice) contributions, voice tutoring cost, and the voice settings. */
export default async function AdminVoicePage() {
  await assertAdminPage('content');
  const admin = createAdminClient();
  const [{ data: contrib, error: cErr }, { data: usage }, settings, tutor] = await Promise.all([
    admin.from('voice_contributions').select('user_id, language, recorded, validated, sentences, at_hub, confirmed_at, day'),
    admin.from('session_usage_log').select('session_id, usage_type, provider, model, input_tokens, output_tokens, characters_count, audio_duration_ms'),
    voiceSettings(admin),
    tutorSettings(admin),
  ]);
  const rows = contrib ?? [];
  const learners = new Set(rows.map((r) => r.user_id)).size;
  const byLang = CV_LANGS.map((l) => {
    const rs = rows.filter((r) => r.language === l.code);
    return {
      ...l,
      learners: new Set(rs.map((r) => r.user_id)).size,
      recorded: rs.reduce((s, r) => s + r.recorded, 0),
      validated: rs.reduce((s, r) => s + r.validated, 0),
      sentences: rs.reduce((s, r) => s + r.sentences, 0),
      confirmed: rs.filter((r) => r.confirmed_at).length,
    };
  });
  const u = (usage ?? []) as UsageRow[];
  const flags = sessionSettings(u);
  const before = summarise(u.filter((r) => !flags.get(r.session_id)));
  const after = summarise(u.filter((r) => flags.get(r.session_id)));
  // Defaults for the cohort estimate: today's settings and counts.
  const [oh, prog, { count: groups }, { count: certified }] = await Promise.all([
    officeHourSettings(admin),
    programmeSettings(admin),
    admin.from('cohort_groups').select('id', { count: 'exact', head: true }),
    admin.from('programme_tutors').select('id', { count: 'exact', head: true }).in('status', ['certified', 'live']),
  ]);
  const perHour = after.sessions ? after.perHour.total : before.sessions ? before.perHour.total : 1.5;
  const cohortLearners = Object.values(prog.places as Record<string, number>).reduce((a, b) => a + (Number(b) || 0), 0);

  return (
    <div>
      <PageHeader title="Voice" description="Give Your Voice (Mozilla Common Voice) contributions, what voice tutoring costs, and the settings that make it cheaper." />
      {cErr && <p className="mb-6 rounded-2xl bg-amber/10 px-4 py-3 text-sm text-ink">Run migration 0027_voice.sql in the Supabase SQL editor to turn on Give Your Voice reports.</p>}

      <h2 className="font-serif text-xl font-semibold text-ink">Give Your Voice</h2>
      <p className="mt-1 text-sm text-ink/60">Learners’ own reports. Voluntary: never used for scholarships, grades or access.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Kpi label="Learners contributing" value={String(learners)} />
        <Kpi label="Sentences spoken" value={String(byLang.reduce((s, l) => s + l.recorded, 0))} />
        <Kpi label="Clips checked · sentences written" value={`${byLang.reduce((s, l) => s + l.validated, 0)} · ${byLang.reduce((s, l) => s + l.sentences, 0)}`} />
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-card text-left text-ink/60">
            <tr>
              <th className="px-4 py-2">Language</th>
              <th className="px-4 py-2">Learners</th>
              <th className="px-4 py-2">Spoken</th>
              <th className="px-4 py-2">Checked</th>
              <th className="px-4 py-2">Written</th>
              <th className="px-4 py-2">Hub-confirmed reports</th>
            </tr>
          </thead>
          <tbody>
            {byLang.map((l) => (
              <tr key={l.code} className="border-t border-border">
                <td className="px-4 py-2 font-semibold text-ink">{l.name}</td>
                <td className="px-4 py-2">{l.learners}</td>
                <td className="px-4 py-2">{l.recorded}</td>
                <td className="px-4 py-2">{l.validated}</td>
                <td className="px-4 py-2">{l.sentences}</td>
                <td className="px-4 py-2">{l.confirmed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 font-serif text-xl font-semibold text-ink">Live tutor cost per learner-hour</h2>
      <p className="mt-1 text-sm text-ink/60">Repriced at today’s list prices (see apps/web/src/lib/voiceCost.ts). Full report: docs/voice-cost-report.md.</p>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-card text-left text-ink/60">
            <tr>
              <th className="px-4 py-2" />
              <th className="px-4 py-2">Sessions</th>
              <th className="px-4 py-2">Hours</th>
              <th className="px-4 py-2">LiveKit</th>
              <th className="px-4 py-2">Speech to text</th>
              <th className="px-4 py-2">Text to speech</th>
              <th className="px-4 py-2">Language model</th>
              <th className="px-4 py-2">Total per hour</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Before the savings', before],
              ['With the savings on', after],
            ].map(([label, s]) => {
              const c = s as ReturnType<typeof summarise>;
              return (
                <tr key={label as string} className="border-t border-border">
                  <td className="px-4 py-2 font-semibold text-ink">{label as string}</td>
                  <td className="px-4 py-2">{c.sessions}</td>
                  <td className="px-4 py-2">{c.hours.toFixed(1)}</td>
                  {c.sessions ? (
                    <>
                      <td className="px-4 py-2">{usd(c.perHour.livekit)}</td>
                      <td className="px-4 py-2">{usd(c.perHour.stt)}</td>
                      <td className="px-4 py-2">{usd(c.perHour.tts)}</td>
                      <td className="px-4 py-2">{usd(c.perHour.llm)}</td>
                      <td className="px-4 py-2 font-semibold">{usd(c.perHour.total)}</td>
                    </>
                  ) : (
                    <td className="px-4 py-2 text-ink/50" colSpan={5}>
                      No classes yet
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 font-serif text-xl font-semibold text-ink">Estimated cost per cohort</h2>
      <p className="mt-1 text-sm text-ink/60">For the current settings: classes, AI office hours and the one-to-one allowance. Change a number to see what a change would cost before you make it.</p>
      <CohortCost d={{ costPerHour: perHour, learners: cohortLearners || 100, groups: groups || 12, programmes: certified ?? 0, officeHoursPerWeek: oh.days.length, officeHourMinutes: oh.minutes, oneToOneMinutesMonth: tutor.weekly_minutes }} />

      <h2 className="mt-12 font-serif text-xl font-semibold text-ink">AI tutor time</h2>
      <p className="mt-1 text-sm text-ink/60">Each learner&apos;s private time with the AI tutor, started without booking. It resets on the 1st of every month (Kenya time).</p>
      <div className="mt-4 max-w-2xl rounded-2xl border border-border bg-white p-6">
        <ActionForm url="/api/voice" action="tutor" submit="Save" keep>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minutes per learner per month" hint="One-on-one coaching with the AI tutor, each calendar month. 0 turns it off.">
              <input name="weekly_minutes" type="number" min={0} max={300} defaultValue={tutor.weekly_minutes} className={field} />
            </Field>
            <Field label="AI sessions at the same time" hint="Your LiveKit plan's limit: Build (free) 5, Ship 20. Group AI classes count too.">
              <input name="at_once" type="number" min={1} max={600} defaultValue={tutor.at_once} className={field} />
            </Field>
          </div>
        </ActionForm>
      </div>

      <h2 className="mt-12 font-serif text-xl font-semibold text-ink">Voice settings</h2>
      <p className="mt-1 text-sm text-ink/60">Each saving can be switched off again; the tutor then works exactly as before. The live tutor reads these at the start of each class.</p>
      <div className="mt-4 max-w-2xl rounded-2xl border border-border bg-white p-6">
        <ActionForm url="/api/voice" action="settings" submit="Save settings" keep>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="short_replies" defaultChecked={settings.short_replies} className="mt-1 h-4 w-4 accent-[#C97A2B]" />
            <span>
              <b>Short tutor replies.</b> About 2–3 sentences, with “say more” when the learner asks. Cuts the biggest cost (the tutor’s voice).
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="cached_phrases" defaultChecked={settings.cached_phrases} className="mt-1 h-4 w-4 accent-[#C97A2B]" />
            <span>
              <b>Fixed lines from saved audio.</b> The “we finish in about 3 minutes” and goodbye lines are made once and replayed.
            </span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cloud speech to text" hint="nova-3 costs the same as nova-2 and understands Kiswahili. Results: docs/voice-stt-results.md.">
              <select name="stt_cloud" defaultValue={settings.stt_cloud} className={field}>
                <option value="deepgram">Deepgram nova-2 (today)</option>
                <option value="deepgram3">Deepgram nova-3</option>
                <option value="groq">Groq Whisper large-v3-turbo</option>
              </select>
            </Field>
            <Field label="Learners speak" hint="Kiswahili needs nova-3 (or Groq Whisper). No option understands both at once.">
              <select name="stt_language" defaultValue={settings.stt_language} className={field}>
                <option value="en">English (today)</option>
                <option value="sw">Kiswahili</option>
              </select>
            </Field>
            <Field label="Speech to text">
              <select name="stt_mode" defaultValue={settings.stt_mode} className={field}>
                <option value="cloud">Cloud (today)</option>
                <option value="hybrid">Hub first, cloud if it fails</option>
                <option value="local">Hub only</option>
              </select>
            </Field>
            <Field label="Text to speech">
              <select name="tts_mode" defaultValue={settings.tts_mode} className={field}>
                <option value="cloud">Cloud (today)</option>
                <option value="hybrid">Hub first, cloud if it fails</option>
                <option value="local">Hub only</option>
              </select>
            </Field>
            <Field label="Microphone minutes per learner per day" hint="Lesson microphone. 0 = no limit.">
              <input name="daily_stt_minutes" type="number" min={0} max={360} defaultValue={Math.round(settings.daily_stt_seconds / 60)} className={field} />
            </Field>
          </div>
          <Field label="Hub speech server address (Jua Local)" hint="Used when the tutor itself runs at the hub (Jua Local), e.g. http://127.0.0.1:8765">
            <input name="local_url" defaultValue={settings.local_url} placeholder="http://…" className={field} />
          </Field>
        </ActionForm>
      </div>
    </div>
  );
}

import { portalLearner } from '@/lib/portal/core';
import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { staffAccess } from '@/lib/auth/guards';
import { has } from '@/lib/auth/roles';
import { BADGE, CV_LANGS, cvUrl, kenyaDay } from '@/lib/voice';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Give Your Voice · Jua Institute' };

const STEPS: { title: string; body: string; pic: React.ReactNode }[] = [
  {
    title: 'Open your language',
    body: 'Under your language above, tap Speak or Listen and check. The Common Voice website opens.',
    pic: <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />,
  },
  {
    title: 'Speak',
    body: 'Tap the microphone and read the sentence on the screen in a normal voice. Then check it and tap Submit.',
    pic: <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />,
  },
  {
    title: 'Or listen',
    body: 'Play other people’s clips. Did they read the sentence exactly? Tap Yes or No.',
    pic: <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z" />,
  },
  {
    title: 'Tell us here',
    body: 'Come back and tap “I contributed today”. You get the Sauti Yetu badge.',
    pic: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />,
  },
];

export default async function VoicePage() {
  const { admin, learner, user } = await portalLearner('/dashboard/voice');
  const today = kenyaDay();
  const [{ data: mine }, role, fac] = await Promise.all([
    admin.from('voice_contributions').select('id, day, language, recorded, validated, sentences, at_hub, confirmed_at').eq('user_id', learner.id).order('day', { ascending: false }).limit(30),
    staffAccess(user.email),
    admin.from('facilitators').select('id').eq('email', (user.email ?? '').toLowerCase()).eq('active', true).maybeSingle(),
  ]);
  const canConfirm = has(role, ['learning', 'content']) || !!fac.data;
  const { data: hubToday } = canConfirm
    ? await admin.from('voice_contributions').select('id, language, recorded, validated, sentences, confirmed_at, user:platform_users(first_name, last_name)').eq('day', today).eq('at_hub', true).order('created_at')
    : { data: null };
  const langName = (c: string) => CV_LANGS.find((l) => l.code === c)?.name ?? c;
  const total = (mine ?? []).reduce((s, r) => s + r.recorded + r.validated + r.sentences, 0);

  return (
    <div className="max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tan">Give back</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">Give Your Voice</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink/80">
        Help computers understand our languages. Your voice helps build free voice technology for Kiswahili, Dholuo and Kinyarwanda.
      </p>
      {(mine?.length ?? 0) > 0 && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-sm font-bold text-ink">
          ★ {BADGE} · {total} so far
        </p>
      )}

      <section className="mt-8 rounded-3xl border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">What is Common Voice?</h2>
        <p className="mt-2 leading-relaxed text-ink/75">
          Common Voice is a free, public collection of voices run by Mozilla, a non-profit. People everywhere read short sentences aloud, and others check the recordings.
          Anyone can then use them to make phones and computers understand their language. Today most voice technology works well in English and badly in our languages. Your voice helps change that.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-semibold text-ink">Choose your language</h2>
        <div className="mt-4 grid gap-4">
          {CV_LANGS.map((l) => (
            <div key={l.code} className="rounded-3xl border border-border bg-white p-5">
              <p className="font-serif text-xl font-semibold text-ink">{l.name}</p>
              <p className="mt-1 text-sm text-ink/65">{l.note}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href={cvUrl(l.code, 'speak')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold px-6 text-base font-semibold text-ink hover:bg-amber hover:text-white">
                  🎙 Speak
                </a>
                <a href={cvUrl(l.code, 'listen')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-white px-6 text-base font-semibold text-ink hover:border-gold">
                  🎧 Listen and check
                </a>
                <a href={cvUrl(l.code, 'write')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-white px-6 text-base font-semibold text-ink hover:border-gold">
                  ✍ Write sentences
                </a>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink/60">These buttons open Mozilla’s Common Voice website. Speaking and listening need no account. Writing sentences asks you to make a free Mozilla account.</p>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">How to do it</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-3xl border border-border bg-white p-5">
              <svg viewBox="0 0 24 24" className="h-12 w-12 shrink-0 rounded-2xl bg-gold/15 p-2.5 text-amber" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {s.pic}
              </svg>
              <div>
                <p className="font-semibold text-ink">
                  {i + 1}. {s.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink/70">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-ink/65">Find a quiet place, hold the phone a hand’s width from your mouth, and read exactly what is written. Ten sentences take about five minutes.</p>
      </section>

      <section className="mt-10 rounded-3xl border-2 border-amber/40 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">Before you start: privacy and age</h2>
        <ul className="mt-3 space-y-2 text-ink/80">
          <li>• Recordings on Common Voice become public. Never say your name, phone number or anything private.</li>
          <li>• Contributing is optional. It does not change your grades, your course access or any scholarship.</li>
          <li>• Common Voice is open to people over 19. If you are 19 or younger, you need a parent or guardian’s permission, and they must be with you while you take part.</li>
          <li>• Jua never sends your lessons or your talks with the Jua tutor to Common Voice, or anywhere else.</li>
        </ul>
      </section>

      <section className="mt-10 rounded-3xl border border-border bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">I contributed today</h2>
        <p className="mt-1 text-sm text-ink/65">Roughly is fine. Fill in what you did; leave the rest at 0.</p>
        <div className="mt-5">
          <ActionForm url="/api/voice" action="report" submit="Save" done="Asante! Thank you for giving your voice.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Language">
                <select name="language" required className={field} defaultValue="">
                  <option value="" disabled>
                    Choose…
                  </option>
                  {CV_LANGS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Sentences I spoke">
                <input name="recorded" type="number" min={0} max={1000} inputMode="numeric" defaultValue={0} className={field} />
              </Field>
              <Field label="Clips I listened to and checked">
                <input name="validated" type="number" min={0} max={1000} inputMode="numeric" defaultValue={0} className={field} />
              </Field>
              <Field label="Sentences I wrote">
                <input name="sentences" type="number" min={0} max={1000} inputMode="numeric" defaultValue={0} className={field} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink/80">
              <input type="checkbox" name="at_hub" className="h-4 w-4 accent-[#C97A2B]" /> I did this at a Jua hub (your facilitator can confirm it)
            </label>
          </ActionForm>
        </div>
        {(mine?.length ?? 0) > 0 && (
          <div className="mt-6 border-t border-border pt-4">
            <p className="text-sm font-semibold text-ink">My contributions</p>
            <ul className="mt-2 divide-y divide-border text-sm">
              {mine!.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="text-ink/80">
                    {new Date(`${r.day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {langName(r.language)} ·{' '}
                    {[r.recorded && `${r.recorded} spoken`, r.validated && `${r.validated} checked`, r.sentences && `${r.sentences} written`].filter(Boolean).join(', ')}
                    {r.at_hub ? (r.confirmed_at ? ' · confirmed at the hub' : ' · at the hub') : ''}
                  </span>
                  {r.day === today && <ActionButton url="/api/voice" action="remove" extra={{ id: r.id }} label="Remove" ask="Remove this report?" />}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {canConfirm && (
        <section className="mt-10 rounded-3xl border border-border bg-card p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">Hub session: confirm today’s contributions</h2>
          <p className="mt-1 text-sm text-ink/65">You see this because you are a facilitator. Confirm the learners you saw take part.</p>
          {(hubToday?.length ?? 0) === 0 ? (
            <p className="mt-3 text-sm text-ink/60">No hub reports yet today.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {hubToday!.map((r) => {
                const u = (Array.isArray(r.user) ? r.user[0] : r.user) as { first_name: string; last_name: string } | null;
                return (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      <b>{[u?.first_name, u?.last_name].filter(Boolean).join(' ') || 'Learner'}</b> · {langName(r.language)} · {r.recorded + r.validated + r.sentences}
                    </span>
                    {r.confirmed_at ? <span className="font-semibold text-emerald-700">Confirmed</span> : <ActionButton url="/api/voice" action="confirm" extra={{ id: r.id }} label="Confirm" />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

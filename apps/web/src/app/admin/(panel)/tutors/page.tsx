import Link from 'next/link';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { Badge, EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { DAY_NAMES, officeHourSettings } from '@/lib/live/officeHours';
import { TUTORS } from '@/lib/tutors/catalog';

export const dynamic = 'force-dynamic';

const STATUS_TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral' | 'dark'> = { draft: 'neutral', rehearsal: 'amber', certified: 'dark', live: 'green', paused: 'red' };
const FLAG_LABEL: Record<string, string> = { unsure: 'Not sure', refused: 'Refused', safety: 'Safety', minor: 'Under 18', conduct: 'Conduct', low_rating: 'Low rating', repeated: 'Repeated question', technical: 'Technical', review_sample: 'Review sample' };

/** The programmes' AI tutors: one per programme, each certified before it teaches. */
export default async function TutorsPage() {
  await assertAdminPage('tutor_coach');
  const admin = createAdminClient();
  const oh = await officeHourSettings(admin);
  const [{ data: tutors, error }, { data: runs }, { data: knowledge }, { data: flags }] = await Promise.all([
    admin.from('programme_tutors').select('*').order('created_at'),
    admin.from('tutor_exam_runs').select('tutor_id, total, passed, certified, created_at, playbook_version').order('created_at', { ascending: false }).limit(200),
    Promise.all(TUTORS.flatMap((t) => (['lesson', 'faq'] as const).map(async (kind) => ({ slug: t.slug, kind, n: (await admin.from('tutor_knowledge').select('id', { count: 'exact', head: true }).eq('programme_slug', t.slug).eq('kind', kind)).count ?? 0 })))).then((data) => ({ data })),
    admin.from('tutor_flags').select('id, programme_slug, kind, priority, question, detail, created_at, session_ref').eq('status', 'open').order('priority').order('created_at', { ascending: false }).limit(40),
  ]);
  const byTutor = new Map((tutors ?? []).map((t) => [t.programme_slug as string, t]));
  const lastRun = (id: string) => (runs ?? []).find((r) => r.tutor_id === id);
  // Counted per tutor (all tutors together have more pieces than one query returns).
  const kCount = (slug: string, kind: string) => knowledge?.find((k) => k.slug === slug && k.kind === kind)?.n ?? 0;
  const missing = TUTORS.filter((t) => !byTutor.has(t.slug));
  const nameOf = (slug: string) => TUTORS.find((t) => t.slug === slug)?.name ?? slug;

  return (
    <div className="w-full max-w-6xl">
      <PageHeader
        title="AI tutors"
        description="One dedicated AI tutor per programme. Each one teaches only its programme's approved content, and must pass its certification exam (95% overall, 100% on safety and honesty) before it can go live."
      />
      {error && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">The tutor tables are not set up yet. Run migration 0039 in the Supabase SQL editor.</p>}
      {!error && missing.length > 0 && (
        <Panel title={`${missing.length} tutor(s) not created yet`} className="mb-6">
          <p className="text-sm text-ink/70">Creates {missing.map((t) => t.name).join(', ')} with their first playbook, and builds each programme&apos;s knowledge from its approved lessons.</p>
          <div className="mt-3">
            <ActionButton url="/api/admin/tutors" action="seed" label="Create the tutors" />
          </div>
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {TUTORS.filter((t) => byTutor.has(t.slug)).map((seed) => {
          const t = byTutor.get(seed.slug)!;
          const run = lastRun(t.id);
          return (
            <Link key={seed.slug} href={`/admin/tutors/${seed.slug}`} className="block rounded-3xl border border-border bg-white p-5 hover:border-gold">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink font-serif text-xl font-semibold text-gold">{t.name[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-serif text-xl font-semibold text-ink">
                    {t.name} <Badge tone={STATUS_TONE[t.status] ?? 'neutral'}>{t.status}</Badge>
                  </p>
                  <p className="text-sm text-ink/60">{seed.programme}</p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-ink/75">{t.personality}</p>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/55">
                <span>Playbook v{t.playbook_version}</span>
                <span>
                  Knowledge v{t.knowledge_version}: {kCount(seed.slug, 'lesson')} pieces, {kCount(seed.slug, 'faq')} FAQ
                </span>
                <span>{run ? `Last exam ${run.passed}/${run.total}${run.certified ? ' · passed' : ' · not passed'}` : 'No exam yet'}</span>
              </p>
            </Link>
          );
        })}
      </div>

      <Panel title="AI group office hours" className="mt-8">
        <p className="text-sm text-ink/70">
          Each programme whose tutor is certified gets open-question sessions with its tutor: {oh.minutes} minutes, up to {oh.capacity} learners, with raise-your-hand speaking. Now: {oh.days.map((d) => DAY_NAMES[d]).join(' and ')} at {oh.time} (Kenya time). The daily job schedules two weeks ahead and skips times that clash with a class.
        </p>
        <ActionForm url="/api/admin/tutors" action="office_hours" submit="Save and schedule" keep className="mt-4 flex flex-wrap items-end gap-4">
          <fieldset className="flex flex-wrap gap-3 text-sm">
            <legend className="mb-1 font-semibold text-ink">Days</legend>
            {DAY_NAMES.map((d, i) => (
              <label key={d} className="flex items-center gap-1.5">
                <input type="checkbox" name={`day_${i}`} value="1" defaultChecked={oh.days.includes(i)} /> {d.slice(0, 3)}
              </label>
            ))}
          </fieldset>
          <label className="text-sm font-semibold text-ink">
            Time <input type="time" name="time" defaultValue={oh.time} required className="ml-1 rounded-lg border border-border px-2 py-1 font-normal" />
          </label>
          <label className="text-sm font-semibold text-ink">
            Seats <input type="number" name="capacity" min={2} max={20} defaultValue={oh.capacity} required className="ml-1 w-20 rounded-lg border border-border px-2 py-1 font-normal" />
          </label>
        </ActionForm>
      </Panel>

      <Panel title={`Flags to review (${(flags ?? []).length})`} className="mt-8">
        {(flags ?? []).length ? (
          <ul className="divide-y divide-border">
            {(flags ?? []).map((f) => (
              <li key={f.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <Badge tone={f.priority === 'high' ? 'red' : 'amber'}>{FLAG_LABEL[f.kind] ?? f.kind}</Badge>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">
                    {nameOf(f.programme_slug)}: <span className="font-normal">{f.question}</span>
                  </p>
                  <p className="text-ink/60">
                    {f.detail} · {new Date(f.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {f.session_ref}
                  </p>
                </div>
                <ActionButton url="/api/admin/tutors" action="flag_close" extra={{ id: f.id }} label="Close" />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Nothing to review" text="Flags appear when a tutor is not sure, refuses something, or sees a safety concern." />
        )}
      </Panel>
    </div>
  );
}

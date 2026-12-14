import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { EmptyState, PageHeader } from '@/components/admin/ui';
import { ActionButton, ActionForm } from '@/components/portal/ui';
import { COHORT, TIERS } from '@/content/programme';
import { AI_USD_PER_HOUR, CLASS_MIN, CLASS_WEEKS, COHORT_WEEKS, DAYS, GROUP_MAX, LIVEKIT_FREE_MIN, OFFICE_AI_MIN, OFFICE_HUMAN_MIN, SLOTS, capacity, hm } from '@/lib/timetable';
import { cohortGroups, classEvents } from '@/lib/groups';
import { maintenanceWindows, windowLabel } from '@/lib/maintenance';

export const dynamic = 'force-dynamic';

const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString('en-GB');
const usd = (x: number) => `US$${Math.round(x).toLocaleString('en-GB')}`;
const num = (v: string | undefined, d: number, lo: number, hi: number) => {
  const x = Number(v);
  return Number.isFinite(x) && x >= lo && x <= hi ? x : d;
};

function Tile({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-border">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{k}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-ink">{v}</p>
      {sub && <p className="mt-0.5 text-xs text-ink/55">{sub}</p>}
    </div>
  );
}

/** Timetable & groups: plan people and the AI tutor budget, then build and publish a timetable with no clashes. */
export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ learners?: string; avg?: string; fh?: string }> }) {
  await assertAdminPage('learning');
  const sp = await searchParams;
  const admin = createAdminClient();
  const places = TIERS.reduce((s, t) => s + t.places, 0);
  const [{ groups, error }, { data: courses }, { data: facs }, { data: teach }, { data: admitted }, { data: users }] = await Promise.all([
    cohortGroups(admin),
    admin.from('courses').select('id, title').neq('status', 'hidden').order('title'),
    admin.from('facilitators').select('id, name').eq('active', true).order('name'),
    admin.from('facilitator_courses').select('facilitator_id, course_id'),
    admin.from('programme_applications').select('user_id, programmes').eq('cohort', COHORT.key).eq('status', 'admitted'),
    admin.from('platform_users').select('id, first_name, last_name'),
  ]);
  const title = new Map((courses ?? []).map((c) => [c.id, c.title as string]));
  const facName = new Map((facs ?? []).map((f) => [f.id, f.name as string]));
  const nameOf = new Map((users ?? []).map((u) => [u.id, `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim()]));
  const programmes = (courses ?? []).length || 6;

  // Planner: the full cohort by default, adjustable.
  const learners = num(sp.learners, places, 1, 5000);
  const avg = num(sp.avg, 1.5, 1, 2);
  const fh = num(sp.fh, 10, 1, 60);
  const plan = capacity({ learners, avgProgrammes: avg, facilitatorHours: fh, programmes });
  const nowLearners = (admitted ?? []).length;
  const nowPlaces = (admitted ?? []).reduce((s, a) => s + ((a.programmes ?? []) as string[]).length, 0);
  const real = groups.length ? capacity({ learners: nowLearners || 1, avgProgrammes: nowLearners ? nowPlaces / nowLearners : 1, facilitatorHours: fh, programmes, groups: groups.length }) : null;
  const needLivekit = plan.aiMonthMinPeak > LIVEKIT_FREE_MIN;
  const noTeacher = (courses ?? []).filter((c) => !(teach ?? []).some((t) => t.course_id === c.id));
  const published = groups.some((g) => g.published);
  // Planned maintenance that falls on a class (Settings -> Maintenance windows).
  const events = classEvents(groups);
  const clashes = (await maintenanceWindows(admin))
    .filter((w) => Date.parse(w.end) > Date.now())
    .map((w) => ({ w, n: events.filter((c) => c.at < Date.parse(w.end) && c.end > Date.parse(w.start)).length }))
    .filter((x) => x.n);
  const draft = groups.some((g) => !g.published);

  return (
    <div className="w-full max-w-6xl space-y-8">
      <PageHeader
        title="Timetable & groups"
        description={`Learners in the same programme are grouped (${GROUP_MAX} at most). Each group has a ${CLASS_MIN}-minute class with its facilitator and one with the AI tutor every week in weeks 1–${CLASS_WEEKS}, Monday–Friday 17:00–21:00 or Saturday 09:00–17:00 (Kenya time). Every learner also has a ${OFFICE_HUMAN_MIN}-minute office hour with a facilitator each week, and ${OFFICE_AI_MIN} minutes of one-on-one coaching with the AI tutor each month, for all ${COHORT_WEEKS} weeks.`}
      />

      {/* ---------------------------------------------------------------- planner */}
      <section className="rounded-3xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-2xl font-semibold text-ink">What the cohort needs</h2>
            <p className="mt-1 text-sm text-ink/60">Change the numbers to plan. {nowLearners ? `So far ${nowLearners} learner${nowLearners === 1 ? ' is' : 's are'} admitted.` : 'Nobody is admitted yet, so this plans the full cohort.'}</p>
          </div>
          <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/timetable">
            <label className="text-ink/70">
              Learners
              <input name="learners" type="number" min={1} max={5000} defaultValue={learners} className="mt-1 block w-24 rounded-xl border border-border bg-white px-3 py-2" />
            </label>
            <label className="text-ink/70">
              Programmes each (1–2)
              <input name="avg" type="number" step="0.1" min={1} max={2} defaultValue={avg} className="mt-1 block w-24 rounded-xl border border-border bg-white px-3 py-2" />
            </label>
            <label className="text-ink/70">
              Hours a facilitator gives a week
              <input name="fh" type="number" min={1} max={60} defaultValue={fh} className="mt-1 block w-24 rounded-xl border border-border bg-white px-3 py-2" />
            </label>
            <button className="rounded-full bg-ink px-5 py-2 font-semibold text-white">Work it out</button>
          </form>
        </div>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-[0.12em] text-ink/60">People</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Tile k="Groups" v={String(plan.groups)} sub={`${plan.places} programme places across ${programmes} programmes`} />
          <Tile k="Facilitator time a week" v={`${n1(plan.humanWeekH)} h`} sub={`${n1(plan.humanClassH)} h of classes + ${n1(plan.humanOfficeH)} h of office hours`} />
          <Tile k="Facilitators needed" v={String(plan.facilitators)} sub={`at ${fh} h a week each; at least one who can teach each programme`} />
          <Tile k="Facilitator time, whole cohort" v={`${Math.round(plan.humanTotalH)} h`} sub={`classes for ${CLASS_WEEKS} weeks, office hours for ${COHORT_WEEKS}`} />
        </div>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-[0.12em] text-ink/60">AI tutor</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Tile k="AI hours a month" v={`${n1(plan.aiSkillsMonthH)} h`} sub={`months 1–2: ${n1(plan.aiClassH * 4)} h of group classes + ${n1(plan.aiOfficeMonthH)} h of one-on-one; month 3: ${n1(plan.aiMissionMonthH)} h`} />
          <Tile k="AI hours, whole cohort" v={`${Math.round(plan.aiTotalH)} h`} sub={`${COHORT_WEEKS} weeks`} />
          <Tile k="AI cost a month" v={usd(plan.aiCostSkillsMonth)} sub={`months 1–2; month 3 about ${usd(plan.aiCostMissionMonth)}. At about ${usd(AI_USD_PER_HOUR)} per tutor-hour (measured)`} />
          <Tile k="AI cost, whole cohort" v={usd(plan.aiCostTotal)} sub="voice, speech and language model" />
        </div>
        {needLivekit && (
          <p className="mt-4 rounded-2xl bg-gold/15 px-4 py-3 text-sm text-ink">
            <b>Plan ahead:</b> at its busiest the AI tutor needs about {plan.aiMonthMinPeak.toLocaleString('en-GB')} minutes a month. LiveKit&apos;s free plan stops at {LIVEKIT_FREE_MIN.toLocaleString('en-GB')}, so a paid LiveKit plan is
            needed before {COHORT.startsLabel}. The measured cost above already counts LiveKit&apos;s per-minute price.
          </p>
        )}
        <p className="mt-3 text-xs text-ink/50">
          The timetable has {SLOTS.length} class times a week; these groups use {plan.slotsUsed}. Facilitator time counts time with learners only, not preparation.
        </p>
      </section>

      {/* ---------------------------------------------------------------- timetable */}
      <section>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-2xl font-semibold text-ink">{COHORT.name} timetable</h2>
            <p className="text-sm text-ink/60">
              {published ? 'Published: learners and facilitators see their class times.' : groups.length ? 'A draft: only staff see it until you publish.' : 'Build it from the admitted learners and the programmes each facilitator teaches.'}
              {real ? ` ${groups.length} groups: ${n1(real.humanClassH)} h of facilitator classes and ${n1(real.aiClassH)} h of AI tutor classes a week.` : ''}
            </p>
          </div>
          <ActionButton url="/api/admin/timetable" action="build" label={groups.length ? 'Rebuild (add new learners)' : 'Build groups and timetable'} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white" />
          {groups.length > 0 && (draft || !published) && (
            <ActionButton url="/api/admin/timetable" action="publish" label="Publish" ask="Publish the timetable? Learners are told their class times, and the AI tutor classes are scheduled." className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink" />
          )}
          {published && !draft && <ActionButton url="/api/admin/timetable" action="publish" label="Publish changes" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-border" />}
        </div>
        {error && <div className="mt-4"><EmptyState title="Not set up yet" text="Run migration 0034_cohort_groups.sql in Supabase first." /></div>}
        {clashes.map(({ w, n }) => (
          <a key={w.id} href="/admin/maintenance" className="mt-4 block rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
            <b>Planned maintenance {windowLabel(w)}</b> falls on {n} class{n === 1 ? '' : 'es'}. Open Maintenance windows to see which, and tell learners →
          </a>
        ))}
        {noTeacher.length > 0 && (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
            No facilitator teaches {noTeacher.map((c) => c.title).join(', ')} yet. Assign programmes in Live learning → Facilitators, then rebuild.
          </p>
        )}
        {!error && !groups.length && <div className="mt-4"><EmptyState title="No timetable yet" text={nowLearners ? 'Click Build to group the admitted learners.' : 'It can be built as soon as learners are admitted.'} /></div>}

        {groups.length > 0 && (
          <div className="mt-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((d) => {
              const list = groups
                .flatMap((g) => [
                  ...(g.human_day === d ? [{ g, kind: 'human' as const, min: g.human_min! }] : []),
                  ...(g.ai_day === d ? [{ g, kind: 'ai' as const, min: g.ai_min! }] : []),
                ])
                .sort((a, b) => a.min - b.min);
              return (
                <div key={d} className="rounded-2xl border border-border bg-white p-3">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-tan">{DAYS[d]}</p>
                  <ul className="mt-2 space-y-2">
                    {list.map(({ g, kind, min }) => (
                      <li key={`${g.id}${kind}`} className={`rounded-xl px-3 py-2 text-xs ${kind === 'human' ? 'bg-gold/15' : 'bg-ink text-white'}`}>
                        <b className="block">{hm(min)}–{hm(min + CLASS_MIN)}</b>
                        <span className="block">
                          {title.get(g.course_id)} · {g.letter}
                        </span>
                        <span className={kind === 'human' ? 'text-ink/60' : 'text-white/60'}>
                          {kind === 'human' ? (g.facilitator_id ? facName.get(g.facilitator_id) ?? 'Facilitator' : 'No facilitator yet') : 'AI tutor'} · {g.members.length}
                        </span>
                      </li>
                    ))}
                    {!list.length && <li className="text-xs text-ink/40">No classes</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {groups.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink">Groups</h2>
          <div className="mt-3 overflow-x-auto rounded-3xl border border-border bg-white">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="bg-card text-left text-xs uppercase tracking-[0.1em] text-tan">
                <tr>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Learners</th>
                  <th className="px-4 py-3">With the facilitator</th>
                  <th className="px-4 py-3">With the AI tutor</th>
                  <th className="px-4 py-3">Facilitator</th>
                </tr>
              </thead>
              <tbody>
                {[...groups]
                  .sort((a, b) => (title.get(a.course_id) ?? '').localeCompare(title.get(b.course_id) ?? '') || a.letter.localeCompare(b.letter))
                  .map((g) => {
                    const can = (teach ?? []).filter((t) => t.course_id === g.course_id).map((t) => t.facilitator_id);
                    return (
                      <tr key={g.id} className="border-t border-border align-top">
                        <td className="px-4 py-3">
                          <b className="text-ink">
                            {title.get(g.course_id)} · {g.letter}
                          </b>
                          {!g.published && <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-xs text-ink/60">draft</span>}
                        </td>
                        <td className="px-4 py-3 text-ink/70">
                          <details>
                            <summary className="cursor-pointer">{g.members.length}</summary>
                            <p className="mt-1 max-w-xs text-xs text-ink/60">{g.members.map((m) => nameOf.get(m) || 'Learner').join(', ')}</p>
                          </details>
                        </td>
                        <td className="px-4 py-3 text-ink/70">{g.human_day != null ? `${DAYS[g.human_day]} ${hm(g.human_min!)}` : '—'}</td>
                        <td className="px-4 py-3 text-ink/70">{g.ai_day != null ? `${DAYS[g.ai_day]} ${hm(g.ai_min!)}` : '—'}</td>
                        <td className="px-4 py-3">
                          <ActionForm url="/api/admin/timetable" action="facilitator" extra={{ group_id: g.id }} submit="Save" keep className="flex items-center gap-2">
                            <select name="facilitator_id" defaultValue={g.facilitator_id ?? ''} className="rounded-lg border border-border bg-white px-2 py-1.5 text-sm">
                              <option value="">No facilitator</option>
                              {(facs ?? []).map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name}
                                  {can.includes(f.id) ? '' : ' (not assigned this programme)'}
                                </option>
                              ))}
                            </select>
                          </ActionForm>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

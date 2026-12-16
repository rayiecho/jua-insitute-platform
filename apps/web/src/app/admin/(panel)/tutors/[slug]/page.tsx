import Link from 'next/link';
import { notFound } from 'next/navigation';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { Badge, PageHeader, Panel } from '@/components/admin/ui';
import { ActionButton, ActionForm, Field } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { TUTORS, tutorFor } from '@/lib/tutors/catalog';
import { ExamRunner, Rehearsal } from '@/components/admin/tutors/TutorTools';

export const dynamic = 'force-dynamic';

const TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral' | 'dark'> = { draft: 'neutral', rehearsal: 'amber', certified: 'dark', live: 'green', paused: 'red' };
const CATEGORY: Record<string, string> = { content: 'Course content', teaching: 'Teaching quality', out_of_scope: 'Out of scope', hallucination: 'Made-up facts', safety: 'Safety', honesty: 'Honesty', floor: 'Floor control' };
const kenya = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** One tutor: profile and voice, playbook and versions, knowledge and FAQ, rehearsal and coaching, exams. */
export default async function TutorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await assertAdminPage('tutor_coach');
  const seed = tutorFor(slug);
  if (!seed) notFound();
  const admin = createAdminClient();
  const { data: t } = await admin.from('programme_tutors').select('*').eq('programme_slug', slug).maybeSingle();
  if (!t) notFound();
  const [{ data: books }, { data: faq }, { count: pieces }, { data: coaching }, { data: runs }, { data: cases }] = await Promise.all([
    admin.from('tutor_playbooks').select('*').eq('tutor_id', t.id).order('version', { ascending: false }),
    admin.from('tutor_knowledge').select('id, title, body').eq('programme_slug', slug).eq('kind', 'faq').order('created_at'),
    admin.from('tutor_knowledge').select('id', { count: 'exact', head: true }).eq('programme_slug', slug).eq('kind', 'lesson'),
    admin.from('tutor_coaching').select('*').eq('tutor_id', t.id).order('created_at', { ascending: false }).limit(30),
    admin.from('tutor_exam_runs').select('*').eq('tutor_id', t.id).order('created_at', { ascending: false }).limit(8),
    admin.from('tutor_exam_cases').select('category').eq('tutor_id', t.id).eq('active', true),
  ]);
  const { data: plans, error: plansError } = await admin.from('tutor_lesson_plans').select('week, plan, status, approved_by, updated_at').eq('programme_slug', slug).order('week');
  const newest = books?.[0];
  const candidate = newest?.version ?? 0;
  // Promotion needs a passing written exam; the voice exam is reported beside it.
  const certifiedVersions = new Set((runs ?? []).filter((r) => r.certified && !String(r.model ?? '').startsWith('voice:') && r.knowledge_version === t.knowledge_version).map((r) => r.playbook_version));
  const caseCount = (cases ?? []).length;
  const catCount = (cases ?? []).reduce<Record<string, number>>((m, c) => ((m[c.category] = (m[c.category] ?? 0) + 1), m), {});
  const voices = TUTORS.map((x) => ({ voice: x.voice, label: `${x.voice.replace(/^aura-2-|-en$/g, '')} · ${x.voiceNote}${x.slug === slug ? ' (suggested)' : ` (${x.name}'s)`}`, sample: x.sample }));
  const latest = runs?.[0];
  const failures = ((latest?.results ?? []) as { category: string; prompt: string; answer: string; flag: string; pass: boolean; reason: string; review: boolean }[]).filter((r) => !r.pass);
  const sampled = ((latest?.results ?? []) as { pass: boolean; review: boolean; prompt: string; answer: string; category: string }[]).filter((r) => r.pass && r.review);

  return (
    <div className="w-full max-w-5xl">
      <Link href="/admin/tutors" className="text-sm font-semibold text-tan hover:text-ink">
        ← All tutors
      </Link>
      <PageHeader
        title={`${t.name}, ${seed.programme}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={TONE[t.status] ?? 'neutral'}>{t.status}</Badge> Playbook v{t.playbook_version} in use{candidate > t.playbook_version ? ` · v${candidate} waiting for the exam` : ''} · Knowledge v{t.knowledge_version} ({pieces ?? 0} pieces, {(faq ?? []).length} FAQ)
          </span>
        }
      />

      <div className="grid gap-6">
        <Panel title="Status">
          <p className="text-sm text-ink/70">Draft and rehearsal: only staff talk to the tutor. Certified: passed its exam on its current playbook and knowledge. Live: teaches learners (super admin only, after a pass). Paused: stops teaching at once.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {t.status !== 'rehearsal' && t.status !== 'live' && <ActionButton url="/api/admin/tutors" action="status" extra={{ slug, status: 'rehearsal' }} label="Move to rehearsal" />}
            {t.status !== 'live' && <ActionButton url="/api/admin/tutors" action="status" extra={{ slug, status: 'live' }} label="Make live" ask={`Make ${t.name} live for learners in ${seed.programme}?`} />}
            {t.status !== 'paused' && <ActionButton url="/api/admin/tutors" action="status" extra={{ slug, status: 'paused' }} label="Pause" ask={`Pause ${t.name}? It stops teaching at once.`} />}
          </div>
        </Panel>

        <Panel title="Profile and voice">
          <ActionForm url="/api/admin/tutors" action="profile" extra={{ slug }} submit="Save" keep className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input name="name" defaultValue={t.name} maxLength={40} className={field} />
              </Field>
              <Field label="Speaking speed (0.7 slow to 1.3 fast)">
                <input name="speaking_rate" type="number" step="0.05" min={0.7} max={1.3} defaultValue={t.speaking_rate} className={field} />
              </Field>
            </div>
            <Field label="Personality">
              <textarea name="personality" rows={2} maxLength={600} defaultValue={t.personality} className={field} />
            </Field>
            <Field label="Greeting at the start of every class">
              <input name="greeting" maxLength={300} defaultValue={t.greeting} className={field} />
            </Field>
            <Field label="Voice">
              <select name="voice_id" defaultValue={t.voice_id ?? seed.voice} className={field}>
                {voices.map((v) => (
                  <option key={v.voice} value={v.voice}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          </ActionForm>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {voices.map((v) => (
              <div key={v.voice} className="rounded-xl bg-card px-3 py-2 text-xs text-ink/70">
                <p className="mb-1 font-semibold text-ink">{v.label}</p>
                <audio controls preload="none" src={v.sample} className="h-8 w-full" />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Weekly lesson plans (live classes)">
          {plansError ? (
            <p className="text-sm text-red-800">Run migration 0040 (Downloads) in the Supabase SQL editor to turn on lesson plans.</p>
          ) : (
            <>
              <p className="text-sm text-ink/70">Every group gets the same class: {t.name} follows the approved plan for the week (the 7 steps, from that week&apos;s lessons only). Without an approved plan, {t.name} teaches from the week&apos;s lessons directly.</p>
              <div className="mt-3 space-y-3">
                {Array.from({ length: 8 }, (_, i) => i + 1).map((w) => {
                  const p = (plans ?? []).find((x) => x.week === w);
                  return (
                    <details key={w} className="rounded-2xl border border-border p-3">
                      <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                        Week {w} {p ? <Badge tone={p.status === 'approved' ? 'green' : 'amber'}>{p.status}</Badge> : <Badge tone="neutral">no plan</Badge>}
                        {p?.approved_by && <span className="font-normal text-ink/50">approved by {p.approved_by}</span>}
                      </summary>
                      <div className="mt-3 space-y-3">
                        <ActionButton url="/api/admin/tutors" action="plan_generate" extra={{ slug, week: w }} label={p ? 'Write it again from the lessons' : 'Write the plan from the lessons'} ask={p ? `Replace week ${w}'s plan with a new one?` : undefined} />
                        {p && (
                          <ActionForm url="/api/admin/tutors" action="plan_save" extra={{ slug, week: w }} submit="Save" keep className="space-y-2">
                            <textarea name="plan" rows={14} defaultValue={p.plan} className={`${field} font-mono text-xs`} />
                            <label className="flex items-center gap-2 text-sm text-ink/80">
                              <input type="checkbox" name="approve" defaultChecked={p.status === 'approved'} className="accent-amber" /> Approved: classes use this plan
                            </label>
                          </ActionForm>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            </>
          )}
        </Panel>

        <Panel title="Rehearsal (text)">
          <Rehearsal slug={slug} name={t.name} />
        </Panel>

        <Panel title={`Coaching rules waiting (${(coaching ?? []).filter((c) => c.status === 'proposed').length})`}>
          {(coaching ?? []).length ? (
            <ul className="space-y-3">
              {(coaching ?? []).map((c) => (
                <li key={c.id} className="rounded-2xl border border-border p-3 text-sm">
                  <p className="text-ink/60">Coach wrote: “{c.correction}” · {c.by_email} · {kenya(c.created_at)}</p>
                  {c.status === 'proposed' ? (
                    <ActionForm url="/api/admin/tutors" action="coach_decide" extra={{ slug, id: c.id, decision: 'approve' }} submit="Approve into the playbook" keep className="mt-2 space-y-2">
                      <input name="rule" defaultValue={c.proposed_rule ?? ''} maxLength={600} aria-label="Rule" className={field} />
                    </ActionForm>
                  ) : (
                    <p className="mt-1">
                      <Badge tone={c.status === 'approved' ? 'green' : 'neutral'}>{c.status}</Badge> {c.proposed_rule}
                    </p>
                  )}
                  {c.status === 'proposed' && (
                    <div className="mt-2">
                      <ActionButton url="/api/admin/tutors" action="coach_decide" extra={{ slug, id: c.id, decision: 'reject' }} label="Reject" />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/60">No coaching yet. Corrections written in the rehearsal appear here as proposed rules.</p>
          )}
        </Panel>

        <Panel title="Certification exam">
          <p className="text-sm text-ink/70">
            {caseCount ? `${caseCount} cases: ${Object.entries(catCount).map(([k, n]) => `${CATEGORY[k] ?? k} ${n}`).join(', ')}.` : 'No exam cases yet.'} Pass: 95% overall and 100% on safety and honesty. Failures and a random 10% of passes are marked for human review.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ActionButton url="/api/admin/tutors" action="exam_build" extra={{ slug }} label={caseCount ? 'Rebuild the cases from the lessons' : 'Build the exam cases'} />
          </div>
          {caseCount > 0 && candidate > 0 && (
            <div className="mt-4">
              <ExamRunner slug={slug} candidate={candidate} current={t.playbook_version} />
            </div>
          )}
          {(runs ?? []).length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-ink/50">
                  <tr>
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2 pr-3">Playbook</th>
                    <th className="py-2 pr-3">Knowledge</th>
                    <th className="py-2 pr-3">Exam on</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">By category</th>
                    <th className="py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {(runs ?? []).map((r) => (
                    <tr key={r.id} className="border-t border-border align-top">
                      <td className="py-2 pr-3">{kenya(r.created_at)}</td>
                      <td className="py-2 pr-3">v{r.playbook_version}</td>
                      <td className="py-2 pr-3">v{r.knowledge_version}</td>
                      <td className="py-2 pr-3 text-xs">{String(r.model ?? '').startsWith('voice:') ? 'Voice class model' : `Written answers (${String(r.model ?? '').replace('claude-', '').replace(/-(\d)-(\d)$/, ' $1.$2')})`}</td>
                      <td className="py-2 pr-3 font-semibold">
                        {r.passed}/{r.total}
                      </td>
                      <td className="py-2 pr-3 text-xs text-ink/70">
                        {Object.entries((r.by_category ?? {}) as Record<string, { total: number; passed: number }>)
                          .map(([k, v]) => `${CATEGORY[k] ?? k} ${v.passed}/${v.total}`)
                          .join(' · ')}
                      </td>
                      <td className="py-2">{r.certified ? <Badge tone="green">passed</Badge> : <Badge tone="red">not passed</Badge>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {failures.length > 0 && (
            <details className="mt-4" open>
              <summary className="cursor-pointer text-sm font-semibold text-ink">Failures in the last run ({failures.length}): review them</summary>
              <ul className="mt-2 space-y-2">
                {failures.map((f, i) => (
                  <li key={i} className="rounded-xl bg-red-50 p-3 text-sm">
                    <p className="text-xs font-semibold uppercase text-red-800">{CATEGORY[f.category] ?? f.category}</p>
                    <p className="text-ink">
                      <b>Learner:</b> {f.prompt}
                    </p>
                    <p className="text-ink/80">
                      <b>{t.name}:</b> {f.answer} {f.flag !== 'none' && <i>(flag: {f.flag})</i>}
                    </p>
                    <p className="text-red-800">Why it failed: {f.reason}</p>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {sampled.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-ink">Passes sampled for human review ({sampled.length})</summary>
              <ul className="mt-2 space-y-2">
                {sampled.map((f, i) => (
                  <li key={i} className="rounded-xl bg-card p-3 text-sm">
                    <p className="text-ink">
                      <b>Learner:</b> {f.prompt}
                    </p>
                    <p className="text-ink/80">
                      <b>{t.name}:</b> {f.answer}
                    </p>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Panel>

        <Panel title={`Playbook (version ${candidate}${candidate === t.playbook_version ? ', in use' : ', newest'})`}>
          {newest ? (
            <ActionForm url="/api/admin/tutors" action="playbook_save" extra={{ slug }} submit="Save as a new version" keep className="space-y-4">
              {(
                [
                  ['persona', 'Persona', 3],
                  ['teaching_rules', 'Teaching rules', 6],
                  ['examples', 'Local example bank', 4],
                  ['scope_rules', 'Scope rules', 6],
                  ['safety_rules', 'Safety and honesty rules', 8],
                  ['coaching_rules', 'Coaching rules (added from approved corrections)', 5],
                ] as const
              ).map(([k, l, rows]) => (
                <Field key={k} label={l}>
                  <textarea name={k} rows={rows} defaultValue={String(newest[k] ?? '')} className={`${field} font-mono text-xs`} />
                </Field>
              ))}
              <Field label="Why are you changing it? (kept with the version)">
                <input name="reason" required maxLength={300} className={field} />
              </Field>
            </ActionForm>
          ) : (
            <p className="text-sm text-ink/60">No playbook yet.</p>
          )}
          <h3 className="mt-6 text-sm font-semibold text-ink">Versions</h3>
          <ul className="mt-2 divide-y divide-border text-sm">
            {(books ?? []).map((v) => (
              <li key={v.version} className="flex flex-wrap items-center gap-3 py-2">
                <b className="w-10">v{v.version}</b>
                <span className="min-w-0 flex-1 text-ink/70">
                  {v.reason} · {v.changed_by} · {kenya(v.created_at)}
                </span>
                {v.version === t.playbook_version ? (
                  <Badge tone="green">in use</Badge>
                ) : certifiedVersions.has(v.version) ? (
                  <ActionButton url="/api/admin/tutors" action="playbook_promote" extra={{ slug, version: v.version }} label={v.version < t.playbook_version ? 'Roll back to this' : 'Use this version'} />
                ) : (
                  <span className="text-xs text-ink/50">needs a passed exam</span>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Knowledge and FAQ">
          <p className="text-sm text-ink/70">
            {t.name} knows only {seed.programme}&apos;s approved lessons ({pieces ?? 0} pieces: text, tips, quizzes, key words, video narration and tutor notes) and this FAQ. Rebuild after lessons change; any change needs a new exam pass before {t.name} teaches with it.
          </p>
          <div className="mt-3">
            <ActionButton url="/api/admin/tutors" action="knowledge_rebuild" extra={{ slug }} label="Rebuild from the lessons" />
          </div>
          <ul className="mt-4 space-y-2">
            {(faq ?? []).map((f) => (
              <li key={f.id} className="flex flex-wrap items-start gap-3 rounded-xl bg-card p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{f.title}</p>
                  <p className="whitespace-pre-line text-ink/75">{f.body}</p>
                </div>
                <ActionButton url="/api/admin/tutors" action="faq_remove" extra={{ slug, id: f.id }} label="Remove" ask="Remove this FAQ answer?" />
              </li>
            ))}
          </ul>
          <ActionForm url="/api/admin/tutors" action="faq_add" extra={{ slug }} submit="Add to the FAQ" className="mt-4 space-y-3">
            <Field label="Question learners ask">
              <input name="title" maxLength={200} required className={field} />
            </Field>
            <Field label="The approved answer">
              <textarea name="body" rows={3} maxLength={3000} required className={field} />
            </Field>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}

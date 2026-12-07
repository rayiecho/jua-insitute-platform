import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { accessSettings, loadAccess, usd, type AccessSettings } from '@/lib/access';
import { currentRound, slots, tierName, type Round, type Score } from '@/lib/access/scholarships';
import { weekOpensAt } from '@/lib/access/rules';
import { oldProgramIds } from '@/lib/courses/old';
import { T } from '@/content/access-text';
import { Act, ConfirmPayment, MiniForm, ReviewPanel, SettingsForm } from './AdminAccessActions';

/**
 * The access and scholarships dashboard: applications and review, rounds and slots, payments,
 * the Scholarship Fund, referrals and commissions, the funnel per course, settings and staff.
 * Shown at /admin/access (owner) and /review (staff: reviewers see applications only).
 */
type Db = ReturnType<typeof createAdminClient>;
type Sp = { tab?: string; app?: string; status?: string; course?: string };

const TABS = [
  ['applications', 'Applications'],
  ['rounds', 'Rounds & slots'],
  ['payments', 'Payments'],
  ['fund', 'Scholarship Fund'],
  ['referrals', 'Referrals'],
  ['funnel', 'Funnel'],
  ['learners', 'Hub learners'],
  ['settings', 'Settings'],
  ['staff', 'Staff'],
] as const;

const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }) : '');
const pct = (n: number | null | undefined) => (n == null ? '–' : `${Math.round(n * 100)}%`);
const one = <X,>(v: unknown): X | null => (Array.isArray(v) ? ((v[0] as X) ?? null) : ((v as X) ?? null));
const card = 'rounded-3xl border border-border bg-white p-5';

export async function AccessAdmin({ base, role, sp }: { base: string; role: 'admin' | 'reviewer'; sp: Sp }) {
  const admin = createAdminClient();
  const tabs = role === 'admin' ? TABS : TABS.filter(([k]) => k === 'applications');
  const tab = tabs.some(([k]) => k === sp.tab) ? sp.tab! : 'applications';
  const probe = await admin.from('scholarship_rounds').select('id').limit(1);
  if (probe.error)
    return <p className="rounded-2xl bg-gold/15 px-4 py-3 text-ink">Run migration 0026_access_and_scholarships.sql in Supabase first. Until then nothing here can be saved.</p>;
  const settings = await accessSettings(admin);
  return (
    <div>
      <nav className="mb-6 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`${base}?tab=${k}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k && !sp.app ? 'bg-ink text-white' : 'border border-border bg-white text-ink'}`}>
            {label}
          </Link>
        ))}
      </nav>
      {sp.app ? (
        <Review id={sp.app} base={base} role={role} settings={settings} />
      ) : tab === 'applications' ? (
        <Applications base={base} sp={sp} settings={settings} />
      ) : tab === 'rounds' ? (
        <Rounds />
      ) : tab === 'payments' ? (
        <Payments settings={settings} />
      ) : tab === 'fund' ? (
        <Fund settings={settings} />
      ) : tab === 'referrals' ? (
        <Referrals />
      ) : tab === 'funnel' ? (
        <Funnel />
      ) : tab === 'learners' ? (
        <HubLearners />
      ) : tab === 'settings' ? (
        <Settings settings={settings} />
      ) : (
        <Staff />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ applications
function SlotBar({ s }: { s: Awaited<ReturnType<typeof slots>> }) {
  return (
    <div className={`${card} mb-6 grid gap-4 sm:grid-cols-3`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-tan">Round</p>
        <p className="font-semibold text-ink">{s.round.name}</p>
        <p className="text-sm text-ink/60">
          {date(s.round.opens_at)} – {date(s.round.closes_at)}
        </p>
      </div>
      {(['full', 'partial'] as const).map((k) => (
        <div key={k}>
          <p className="text-xs font-bold uppercase tracking-wider text-tan">{k === 'full' ? 'Full Scholarships' : 'Partial (80% + 50%)'}</p>
          <p className="font-serif text-2xl font-semibold text-ink">
            {s[k].used} <span className="text-base text-ink/50">of {s[k].cap} used</span>
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-card">
            <div className="h-full bg-gold" style={{ width: `${s[k].cap ? Math.min(100, (s[k].used / s[k].cap) * 100) : 0}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

async function Applications({ base, sp, settings }: { base: string; sp: Sp; settings: AccessSettings }) {
  const admin = createAdminClient();
  const round = await currentRound(admin);
  const s = round ? await slots(admin, round) : null;
  const status = sp.status ?? 'waiting';
  let q = admin.from('scholarship_applications').select('id, user_id, course_id, status, tier_requested, tier_awarded, score, submitted_at, decided_at, offer_expires_at, answers, course:courses(title), user:platform_users(first_name, last_name, email)').neq('status', 'draft').order('submitted_at', { ascending: false }).limit(300);
  if (status === 'waiting') q = q.in('status', ['submitted', 'under_review', 'waitlisted']);
  else if (status === 'scholars') q = q.in('status', ['awarded', 'accepted', 'paused']);
  else if (status !== 'all') q = q.eq('status', status);
  if (sp.course) q = q.eq('course_id', sp.course);
  const [{ data: apps }, { count: drafts }] = await Promise.all([q, admin.from('scholarship_applications').select('id', { count: 'exact', head: true }).eq('status', 'draft')]);
  const scholars = status === 'scholars' ? await scholarHealth(admin, (apps ?? []).filter((a) => a.status === 'accepted'), settings) : new Map<string, string>();
  const filters: [string, string][] = [['waiting', 'To review'], ['scholars', 'Scholars'], ['declined', 'Declined'], ['expired', 'Expired'], ['withdrawn', 'Withdrawn'], ['all', 'All']];
  return (
    <>
      {s ? <SlotBar s={s} /> : <p className="mb-6 rounded-2xl bg-gold/15 px-4 py-3">No scholarship round is open today. New applications join the waitlist. Add or change a round under Rounds &amp; slots.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {filters.map(([k, label]) => (
          <Link key={k} href={`${base}?tab=applications&status=${k}`} className={`rounded-full px-3 py-1.5 font-semibold ${status === k ? 'bg-gold text-ink' : 'bg-card text-ink/70'}`}>
            {label}
          </Link>
        ))}
        <span className="ml-auto text-ink/55">{drafts ?? 0} learners have started a form but not sent it.</span>
      </div>
      <div className="overflow-x-auto rounded-3xl border border-border bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-card text-left text-ink/70">
            <tr>
              {['Learner', 'Course', 'Asked for', 'Score', 'Suggested', status === 'scholars' ? 'Keeping up' : 'Sent', 'Status'].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(apps ?? []).map((a) => {
              const u = one<{ first_name: string; last_name: string; email: string }>(a.user);
              const sc = a.score as Score | null;
              return (
                <tr key={a.id} className="hover:bg-card/60">
                  <td className="px-4 py-3">
                    <Link href={`${base}?app=${a.id}`} className="font-semibold text-ink underline decoration-gold">
                      {String((a.answers as { name?: string })?.name || [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.email)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{one<{ title: string }>(a.course)?.title}</td>
                  <td className="px-4 py-3">{tierName(a.tier_requested)}</td>
                  <td className="px-4 py-3 font-semibold">{sc ? pct(sc.total) : '–'}</td>
                  <td className="px-4 py-3">{sc?.suggested ? tierName(sc.suggested) : sc ? 'Decline' : '–'}</td>
                  <td className="px-4 py-3">{status === 'scholars' ? (scholars.get(a.id) ?? '–') : date(a.submitted_at)}</td>
                  <td className="px-4 py-3">
                    {T.status[a.status] ?? a.status}
                    {a.tier_awarded ? ` · ${tierName(a.tier_awarded)}` : ''}
                  </td>
                </tr>
              );
            })}
            {!apps?.length && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink/55">
                  Nothing here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** For accepted scholars: days since they were last active, and weeks left unfinished past the deadline. */
async function scholarHealth(admin: Db, list: { id: string; user_id: string; course_id: string }[], s: AccessSettings) {
  const out = new Map<string, string>();
  for (const a of list) {
    const [{ data: enr }, { data: last }, { data: prac }, { data: weeks }] = await Promise.all([
      admin.from('enrollments').select('enrolled_at').eq('user_id', a.user_id).eq('course_id', a.course_id).maybeSingle(),
      admin.from('lesson_completions').select('completed_at, node:curriculum_nodes!inner(course_id, week_id)').eq('user_id', a.user_id).eq('node.course_id', a.course_id).order('completed_at', { ascending: false }).limit(500),
      admin.from('practice_days').select('day').eq('user_id', a.user_id).eq('course_id', a.course_id).order('day', { ascending: false }).limit(1),
      admin.from('course_weeks').select('id, week_number, nodes:curriculum_nodes(id, content_status)').eq('course_id', a.course_id),
    ]);
    const lastAt = Math.max(last?.[0] ? new Date(last[0].completed_at).getTime() : 0, prac?.[0] ? new Date(String(prac[0].day)).getTime() : 0);
    const idle = lastAt ? Math.floor((Date.now() - lastAt) / 86_400_000) : null;
    const doneNodes = new Set<string>();
    const { data: ids } = await admin.from('lesson_completions').select('node_id').eq('user_id', a.user_id);
    (ids ?? []).forEach((x) => doneNodes.add(x.node_id));
    const started = enr?.enrolled_at ? new Date(enr.enrolled_at).getTime() : Date.now();
    const behind = (weeks ?? []).filter((w) => {
      const due = weekOpensAt(started, w.week_number) + s.scholar_week_deadline_weeks * 7 * 86_400_000;
      const nodes = ((w.nodes ?? []) as { id: string; content_status: string }[]).filter((n) => !['draft', 'archived'].includes(n.content_status));
      return due < Date.now() && nodes.some((n) => !doneNodes.has(n.id));
    }).length;
    const warn = (idle ?? 999) >= s.scholar_inactive_weeks * 7;
    out.set(a.id, `${idle == null ? 'Not active yet' : idle === 0 ? 'Active today' : `Last active ${idle} days ago`}${behind ? ` · ${behind} week(s) behind` : ''}${warn ? ' ⚠' : ''}`);
  }
  return out;
}

async function Review({ id, base, role, settings }: { id: string; base: string; role: 'admin' | 'reviewer'; settings: AccessSettings }) {
  const admin = createAdminClient();
  const { data: a } = await admin.from('scholarship_applications').select('*, course:courses(title, slug), round:scholarship_rounds(*), user:platform_users(first_name, last_name, email, created_at)').eq('id', id).maybeSingle();
  if (!a) return <p>Application not found.</p>;
  const u = one<{ first_name: string; last_name: string; email: string }>(a.user);
  const course = one<{ title: string; slug: string }>(a.course);
  const round = one<Round>(a.round);
  const s = round ? await slots(admin, round) : null;
  const sc = a.score as Score | null;
  const ans = (a.answers ?? {}) as Record<string, string | boolean>;
  const voice = a.voice_path ? (await admin.storage.from('scholarship-voice').createSignedUrl(a.voice_path, 600)).data?.signedUrl : null;
  const health = a.status === 'accepted' ? (await scholarHealth(admin, [a], settings)).get(a.id) : null;
  const waiting = ['submitted', 'under_review', 'waitlisted'].includes(a.status);
  const row = (k: string, v: unknown) => (
    <div className="flex justify-between gap-4 border-b border-border py-2 text-sm last:border-0">
      <span className="text-ink/60">{k}</span>
      <span className="text-right font-semibold text-ink">{String(v ?? '–') || '–'}</span>
    </div>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Link href={`${base}?tab=applications`} className="text-sm font-semibold text-tan">
          ← All applications
        </Link>
        <div className={card}>
          <h2 className="font-serif text-2xl font-semibold text-ink">{String(ans.name || [u?.first_name, u?.last_name].join(' '))}</h2>
          <p className="text-sm text-ink/60">
            {course?.title} · {round?.name ?? 'No round'} · sent {date(a.submitted_at)} · {T.status[a.status] ?? a.status}
            {a.tier_awarded ? ` · ${tierName(a.tier_awarded)}` : ''}
          </p>
          {a.status === 'awarded' && a.offer_expires_at && <p className="mt-2 text-sm">Offer open until {date(a.offer_expires_at)}.</p>}
          {health && <p className="mt-2 text-sm font-semibold">{health}</p>}
        </div>
        <div className={card}>
          <h3 className="mb-2 font-semibold text-ink">Answers</h3>
          {row('Phone (WhatsApp)', ans.phone)}
          {row('Email', ans.email || u?.email)}
          {row('Country, county', [ans.country, ans.county].filter(Boolean).join(', '))}
          {row('Age', ans.age)}
          {row('Doing now', ans.doing)}
          {row('Internet', ans.internet)}
          {row('Can afford', ans.afford)}
          {row('Asked for', tierName(a.tier_requested))}
          {row('Pledge', ans.pledge ? 'Yes' : 'No')}
          {row('Referral code', ans.referral)}
          <div className="mt-3">
            <p className="text-sm text-ink/60">Why they want to finish, and how they will use it</p>
            <p className="mt-1 whitespace-pre-wrap rounded-2xl bg-card p-3 text-sm text-ink">{String(ans.why || '(voice note only)')}</p>
            {voice && <audio controls src={voice} className="mt-2 w-full" />}
          </div>
        </div>
      </div>
      <div className="space-y-6">
        <div className={card}>
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold text-ink">Suggested score</h3>
            <span className="font-serif text-3xl font-semibold text-ink">{sc ? pct(sc.total) : '–'}</span>
          </div>
          {sc ? (
            <>
              <p className="mt-3 text-sm font-semibold">Engagement in weeks 1–2 (50%): {pct(sc.engagement.score)}</p>
              <ul className="ml-4 list-disc text-sm text-ink/70">
                <li>Lessons done: {sc.engagement.lessons}</li>
                <li>Days of practice: {sc.engagement.practiceDays}</li>
                <li>Quiz average: {pct(sc.engagement.quizAvg)}</li>
                <li>Days active: {sc.engagement.activeDays}</li>
              </ul>
              <p className="mt-2 text-sm font-semibold">Need (35%): {pct(sc.need.score)}</p>
              <p className="mt-2 text-sm font-semibold">Motivation (15%): {pct(sc.motivation.score)}</p>
              <p className="ml-4 text-sm text-ink/70">
                {sc.motivation.words} words{sc.motivation.voice ? ', voice note' : ''}
              </p>
              <p className="mt-3 rounded-2xl bg-gold/15 p-3 text-sm">{sc.why}</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink/60">No score yet.</p>
          )}
          <div className="mt-3">
            <Act body={{ action: 'rescore', id: a.id }} label="Update score with today’s activity" />
          </div>
        </div>
        {waiting && (
          <div className={card}>
            <h3 className="mb-3 font-semibold text-ink">Decide</h3>
            <ReviewPanel id={a.id} suggested={sc?.suggested ?? null} requested={a.tier_requested} note={a.reviewer_note ?? ''} fullLeft={s ? s.full.left : 99} partialLeft={s ? s.partial.left : 99} />
          </div>
        )}
        {!waiting && (
          <div className={`${card} space-y-3`}>
            {a.reviewer_note && <p className="text-sm text-ink/75">Note: {a.reviewer_note}</p>}
            {a.decided_by && (
              <p className="text-xs text-ink/50">
                Decided by {a.decided_by} on {date(a.decided_at)}
              </p>
            )}
            {role === 'admin' && a.status === 'accepted' && (
              <div className="flex flex-wrap gap-2">
                <Act body={{ action: 'remind', id: a.id }} label="Send a reminder" />
                <Act body={{ action: 'pause', id: a.id }} label="Pause and release the slot" tone="red" confirm="Pause this scholarship? The learner keeps their progress; the slot becomes free." />
              </div>
            )}
            {role === 'admin' && a.status === 'paused' && <Act body={{ action: 'resume', id: a.id }} label="Restart scholarship" tone="dark" />}
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ rounds
async function Rounds() {
  const admin = createAdminClient();
  const { data: rounds } = await admin.from('scholarship_rounds').select('*').order('opens_at', { ascending: false });
  const withSlots = await Promise.all((rounds ?? []).map(async (r) => ({ r: r as Round, s: await slots(admin, r as Round) })));
  const asDate = (iso: string) => new Date(iso).toISOString().slice(0, 10);
  return (
    <div className="space-y-6">
      {withSlots.map(({ r, s }) => (
        <div key={r.id} className={card}>
          <SlotBar s={s} />
          <MiniForm
            action="round"
            extra={{ id: r.id }}
            submit="Save round"
            fields={[
              { name: 'name', label: 'Name', value: r.name },
              { name: 'cap_full', label: 'Full Scholarship places', type: 'number', value: String(r.cap_full) },
              { name: 'opens_at', label: 'Opens', type: 'date', value: asDate(r.opens_at) },
              { name: 'closes_at', label: 'Closes', type: 'date', value: asDate(r.closes_at) },
              { name: 'cap_partial', label: 'Partial places (80% and 50% together)', type: 'number', value: String(r.cap_partial) },
            ]}
          />
        </div>
      ))}
      <div className={card}>
        <h3 className="mb-3 font-semibold text-ink">New round</h3>
        <MiniForm
          action="round"
          submit="Add round"
          fields={[
            { name: 'name', label: 'Name', placeholder: 'April 2027 Round' },
            { name: 'cap_full', label: 'Full Scholarship places', type: 'number' },
            { name: 'opens_at', label: 'Opens', type: 'date' },
            { name: 'closes_at', label: 'Closes', type: 'date' },
            { name: 'cap_partial', label: 'Partial places', type: 'number' },
          ]}
        />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ payments
async function Payments({ settings }: { settings: AccessSettings }) {
  const admin = createAdminClient();
  const [{ data: pending }, { data: funding }, { data: recent }] = await Promise.all([
    admin.from('manual_payments').select('id, method, code, amount, currency, created_at, course:courses(title), user:platform_users(first_name, last_name, email)').eq('status', 'pending').order('created_at'),
    admin.from('course_funding').select('user_id, course_id, user:platform_users(first_name, last_name, email), course:courses(title)').limit(300),
    admin.from('payments').select('id, amount, currency, method, reference, created_at, course:courses(title), user:platform_users(first_name, last_name)').eq('voided', false).order('created_at', { ascending: false }).limit(20),
  ]);
  const owing = (await Promise.all((funding ?? []).map(async (f) => ({ f, a: await loadAccess(admin, f.user_id, f.course_id) }))))
    .filter(({ a }) => a.remainingUsd > 0.01 && a.paidUsd > 0)
    .map(({ f, a }) => {
      const nextBlock = a.blocks.find((b) => !b.paid);
      const graceEnd = nextBlock ? nextBlock.dueAt + settings.grace_days * 86_400_000 : 0;
      return { f, a, nextBlock, state: !nextBlock ? '' : Date.now() > graceEnd ? 'Overdue: locked' : Date.now() > nextBlock.dueAt ? 'Due now (grace)' : 'Coming up' };
    });
  const nm = (u: unknown) => {
    const x = one<{ first_name: string; last_name: string; email?: string }>(u);
    return [x?.first_name, x?.last_name].filter(Boolean).join(' ') || x?.email || '';
  };
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">Waiting for confirmation ({pending?.length ?? 0})</h2>
        <p className="mb-3 text-sm text-ink/60">Check each code in the M-Pesa or MoMo statement, then confirm the amount actually received.</p>
        <div className="space-y-3">
          {(pending ?? []).map((m) => (
            <div key={m.id} className={card}>
              <p className="font-semibold text-ink">
                {nm(m.user)} · {one<{ title: string }>(m.course)?.title}
              </p>
              <p className="text-sm text-ink/70">
                {m.method === 'momo' ? 'MTN MoMo' : 'M-Pesa'} · code <b className="font-mono">{m.code}</b> · says {Number(m.amount).toLocaleString('en-GB')} {m.currency} · sent {date(m.created_at)}
              </p>
              <div className="mt-3">
                <ConfirmPayment id={m.id} amount={Number(m.amount)} currency={m.currency} />
              </div>
            </div>
          ))}
          {!pending?.length && <p className="text-ink/55">Nothing waiting.</p>}
        </div>
      </section>
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">Paying in parts</h2>
        <div className="overflow-x-auto rounded-3xl border border-border bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-card text-left text-ink/70">
              <tr>
                {['Learner', 'Course', 'Paid', 'Left', 'Next part', 'State'].map((h) => (
                  <th key={h} className="px-4 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {owing.map(({ f, a, nextBlock, state }) => (
                <tr key={`${f.user_id}${f.course_id}`}>
                  <td className="px-4 py-3">{nm(f.user)}</td>
                  <td className="px-4 py-3">{one<{ title: string }>(f.course)?.title}</td>
                  <td className="px-4 py-3">{usd(Math.round(a.paidUsd * 100) / 100)}</td>
                  <td className="px-4 py-3">{usd(a.remainingUsd)}</td>
                  <td className="px-4 py-3">{nextBlock ? `Part ${nextBlock.index + 1} · due ${date(new Date(nextBlock.dueAt).toISOString())}` : '–'}</td>
                  <td className={`px-4 py-3 font-semibold ${state.startsWith('Overdue') ? 'text-red-700' : ''}`}>{state}</td>
                </tr>
              ))}
              {!owing.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-ink/55">
                    No one is paying in parts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">Latest payments</h2>
        <ul className="divide-y divide-border rounded-3xl border border-border bg-white text-sm">
          {(recent ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
              <span>
                {nm(p.user)} · {one<{ title: string }>(p.course)?.title}
              </span>
              <span className="text-ink/60">
                {Number(p.amount).toLocaleString('en-GB')} {p.currency} · {p.method} · {date(p.created_at)}
              </span>
            </li>
          ))}
          {!recent?.length && <li className="px-4 py-6 text-center text-ink/55">No payments yet.</li>}
        </ul>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ the fund
async function Fund({ settings }: { settings: AccessSettings }) {
  const admin = createAdminClient();
  const { data: rows } = await admin.from('fund_ledger').select('amount_usd, created_at, payment:payments(amount, currency, user:platform_users(first_name, last_name), course:courses(title))').order('created_at', { ascending: false }).limit(500);
  const total = (rows ?? []).reduce((s, r) => s + Number(r.amount_usd), 0);
  return (
    <div className="space-y-6">
      <div className={`${card} bg-ink text-white`}>
        <p className="text-sm font-bold uppercase tracking-wider text-gold">Jua Foundation Scholarship Fund</p>
        <p className="mt-2 font-serif text-5xl font-semibold">{usd(Math.round(total * 100) / 100)}</p>
        <p className="mt-1 text-white/70">
          {Math.round(settings.scholarship_fund_share * 100)}% of every full-price payment · about KES {Math.round(total * settings.usd_to_kes).toLocaleString('en-GB')}
        </p>
      </div>
      <ul className="divide-y divide-border rounded-3xl border border-border bg-white text-sm">
        {(rows ?? []).map((r, i) => {
          const p = one<{ amount: number; currency: string; user: unknown; course: unknown }>(r.payment);
          const u = one<{ first_name: string; last_name: string }>(p?.user);
          return (
            <li key={i} className="flex flex-wrap justify-between gap-2 px-4 py-3">
              <span>
                {[u?.first_name, u?.last_name].join(' ')} · {one<{ title: string }>(p?.course)?.title}
              </span>
              <span className="font-semibold">
                +{usd(Number(r.amount_usd))} <span className="font-normal text-ink/55">{date(r.created_at)}</span>
              </span>
            </li>
          );
        })}
        {!rows?.length && <li className="px-4 py-6 text-center text-ink/55">Nothing yet. The fund grows with every full-price payment.</li>}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ referrals
async function Referrals() {
  const admin = createAdminClient();
  const [{ data: marketers }, { data: codes }, { data: refs }, { data: comms }, { data: pays }] = await Promise.all([
    admin.from('marketers').select('*').order('created_at'),
    admin.from('referral_codes').select('code, user_id, marketer_id'),
    admin.from('referrals').select('user_id, code'),
    admin.from('commissions').select('marketer_id, month, amount_usd, paid'),
    admin.from('payments').select('user_id').eq('voided', false),
  ]);
  const payers = new Set((pays ?? []).map((p) => p.user_id));
  const learnerRefs = (refs ?? []).filter((r) => (codes ?? []).find((c) => c.code === r.code)?.user_id).length;
  return (
    <div className="space-y-6">
      {(marketers ?? []).map((m) => {
        const code = (codes ?? []).find((c) => c.marketer_id === m.id)?.code;
        const mine = (refs ?? []).filter((r) => r.code === code);
        const months = new Map<string, { owed: number; paid: number }>();
        (comms ?? [])
          .filter((c) => c.marketer_id === m.id)
          .forEach((c) => {
            const x = months.get(c.month) ?? { owed: 0, paid: 0 };
            if (c.paid) x.paid += Number(c.amount_usd);
            else x.owed += Number(c.amount_usd);
            months.set(c.month, x);
          });
        return (
          <div key={m.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">
                  {m.name} {!m.active && <span className="text-sm text-ink/50">(inactive)</span>}
                </p>
                <p className="text-sm text-ink/60">{[m.phone, m.email].filter(Boolean).join(' · ')}</p>
              </div>
              <span className="rounded-full bg-gold/20 px-3 py-1 font-mono font-bold">{code}</span>
            </div>
            <p className="mt-2 text-sm">
              {mine.length} learners referred · {mine.filter((r) => payers.has(r.user_id)).length} paying
            </p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {[...months.entries()]
                  .sort((a, b) => b[0].localeCompare(a[0]))
                  .map(([month, x]) => (
                    <tr key={month} className="border-t border-border">
                      <td className="py-2">{month}</td>
                      <td className="py-2">Owed {usd(Math.round(x.owed * 100) / 100)}</td>
                      <td className="py-2 text-ink/60">Paid {usd(Math.round(x.paid * 100) / 100)}</td>
                      <td className="py-2 text-right">{x.owed > 0 && <Act body={{ action: 'commission_paid', id: m.id, month }} label="Mark paid" />}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <div className="mt-3">
              <Act body={{ action: 'marketer_active', id: m.id, active: !m.active }} label={m.active ? 'Set inactive' : 'Set active'} />
            </div>
          </div>
        );
      })}
      <div className={card}>
        <h3 className="mb-3 font-semibold text-ink">Add a marketer</h3>
        <MiniForm action="marketer_add" submit="Add and make a code" fields={[{ name: 'name', label: 'Name' }, { name: 'phone', label: 'Phone' }, { name: 'email', label: 'Email' }]} />
      </div>
      <p className="text-sm text-ink/60">Learners referred by other learners: {learnerRefs} (tracked for future rewards).</p>
    </div>
  );
}

// ------------------------------------------------------------------ funnel
async function Funnel() {
  const admin = createAdminClient();
  const old = await oldProgramIds(admin);
  const { data: courses } = await admin.from('courses').select('id, title').eq('status', 'live');
  const s = await accessSettings(admin);
  const rows = await Promise.all(
    (courses ?? [])
      .filter((c) => !old.has(c.id))
      .map(async (c) => {
        const [{ data: enr }, { data: weeks }, { data: apps }, { data: pays }] = await Promise.all([
          admin.from('enrollments').select('user_id').eq('course_id', c.id),
          admin.from('course_weeks').select('week_number, nodes:curriculum_nodes(id, content_status)').eq('course_id', c.id),
          admin.from('scholarship_applications').select('user_id, status').eq('course_id', c.id).neq('status', 'draft'),
          admin.from('payments').select('user_id').eq('course_id', c.id).eq('voided', false),
        ]);
        const live = (w: { nodes: unknown }) => ((w.nodes ?? []) as { id: string; content_status: string }[]).filter((n) => !['draft', 'archived'].includes(n.content_status)).map((n) => n.id);
        const early = (weeks ?? []).filter((w) => w.week_number <= s.free_weeks).flatMap(live);
        const all = (weeks ?? []).flatMap(live);
        const users = (enr ?? []).map((e) => e.user_id);
        const { data: done } = users.length && all.length ? await admin.from('lesson_completions').select('user_id, node_id').in('user_id', users).in('node_id', all) : { data: [] };
        const by = new Map<string, Set<string>>();
        (done ?? []).forEach((d) => by.set(d.user_id, (by.get(d.user_id) ?? new Set()).add(d.node_id)));
        const finished = (ids: string[]) => users.filter((u) => ids.length && ids.every((id) => by.get(u)?.has(id))).length;
        return {
          title: c.title,
          steps: [
            users.length,
            finished(early),
            new Set((apps ?? []).map((a) => a.user_id)).size,
            new Set((apps ?? []).filter((a) => ['awarded', 'accepted', 'paused'].includes(a.status)).map((a) => a.user_id)).size,
            new Set((pays ?? []).map((p) => p.user_id)).size,
            finished(all),
          ],
        };
      }),
  );
  const heads = ['Started week 1', `Finished week ${s.free_weeks}`, 'Applied', 'Awarded', 'Paid', 'Finished course'];
  return (
    <div className="overflow-x-auto rounded-3xl border border-border bg-white">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-card text-left text-ink/70">
          <tr>
            <th className="px-4 py-3">Course</th>
            {heads.map((h) => (
              <th key={h} className="px-4 py-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.title}>
              <td className="px-4 py-3 font-semibold">{r.title}</td>
              {r.steps.map((n, i) => (
                <td key={i} className="px-4 py-3">
                  <b>{n}</b>
                  {i > 0 && r.steps[0] > 0 && <span className="ml-1 text-xs text-ink/50">{Math.round((n / r.steps[0]) * 100)}%</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ hub learners
async function HubLearners() {
  const admin = createAdminClient();
  const { data: users } = await admin.from('platform_users').select('id, first_name, last_name, email, hub_learner').order('created_at', { ascending: false }).limit(500);
  const s = await accessSettings(admin);
  return (
    <div>
      <p className="mb-4 text-sm text-ink/65">
        Hub learners study at a physical Jua hub. {s.hub_learners_free ? 'While "Hub learners free" is on (Settings), they get full access to every course.' : '"Hub learners free" is off in Settings, so this mark changes nothing at the moment.'}
      </p>
      <ul className="divide-y divide-border rounded-3xl border border-border bg-white text-sm">
        {(users ?? []).map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>
              <b>{[u.first_name, u.last_name].filter(Boolean).join(' ') || '–'}</b> <span className="text-ink/55">{u.email}</span>
            </span>
            {u.hub_learner ? <Act body={{ action: 'hub', id: u.id, value: false }} label="Hub learner ✓ (remove)" tone="gold" /> : <Act body={{ action: 'hub', id: u.id, value: true }} label="Mark as hub learner" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ settings
async function Settings({ settings }: { settings: AccessSettings }) {
  const admin = createAdminClient();
  const old = await oldProgramIds(admin);
  const { data: courses } = await admin.from('courses').select('id, slug, title, weeks:course_weeks(week_number)').eq('status', 'live');
  const list = (courses ?? []).filter((c) => !old.has(c.id)).map((c) => ({ slug: c.slug, title: c.title, weeks: Math.max(1, ...((c.weeks ?? []) as { week_number: number }[]).map((w) => w.week_number)) }));
  const fields = [
    {
      title: 'Access and price',
      rows: [
        { key: 'free_weeks', label: 'Free weeks', kind: 'number' as const },
        { key: 'course_price_usd', label: 'Course price (US$)', kind: 'number' as const },
        { key: 'max_instalments', label: 'Most parts to pay in', kind: 'number' as const, hint: '1 to 3' },
        { key: 'grace_days', label: 'Grace days after a part is due', kind: 'number' as const },
        { key: 'review_extension_days', label: 'Extra days of week 3 while an application is reviewed', kind: 'number' as const },
        { key: 'hub_learners_free', label: 'Hub learners free (pilot)', kind: 'bool' as const },
      ],
    },
    {
      title: 'Exchange rates',
      rows: [
        { key: 'usd_to_kes', label: 'KES for US$1', kind: 'number' as const },
        { key: 'usd_to_rwf', label: 'RWF for US$1', kind: 'number' as const },
      ],
    },
    {
      title: 'Founding price (launch offer)',
      rows: [
        { key: 'founding_price_enabled', label: 'Founding price on', kind: 'bool' as const },
        { key: 'founding_price_usd', label: 'Founding price (US$)', kind: 'number' as const },
        { key: 'founding_price_limit', label: 'For the first … paying learners', kind: 'number' as const },
      ],
    },
    {
      title: 'Fund and commission',
      rows: [
        { key: 'scholarship_fund_share', label: 'Share to the Scholarship Fund', kind: 'number' as const, hint: '0.20 = 20% of full-price payments' },
        { key: 'marketer_commission_share', label: 'Marketer commission', kind: 'number' as const, hint: '0.20 = 20% of fees received' },
      ],
    },
    {
      title: 'Scholarships',
      rows: [
        { key: 'offer_accept_days', label: 'Days to accept an award', kind: 'number' as const },
        { key: 'scholar_week_deadline_weeks', label: 'Weeks to finish each week', kind: 'number' as const },
        { key: 'scholar_inactive_weeks', label: 'Inactive weeks before pausing', kind: 'number' as const },
      ],
    },
    {
      title: 'Practice',
      rows: [
        { key: 'tutor_turns_per_day', label: 'AI tutor practice messages per day', kind: 'number' as const },
        { key: 'leaderboard', label: 'Class leaderboard', kind: 'bool' as const },
      ],
    },
    {
      title: 'Payment instructions (learners see these)',
      rows: [
        { key: 'mpesa_paybill', label: 'M-Pesa Paybill number', kind: 'text' as const },
        { key: 'mpesa_account', label: 'Paybill account', kind: 'text' as const, hint: 'Empty = the learner’s phone number' },
        { key: 'mpesa_till', label: 'Or M-Pesa Till (Buy Goods)', kind: 'text' as const },
        { key: 'mpesa_name', label: 'M-Pesa name shown', kind: 'text' as const },
        { key: 'momo_number', label: 'MTN MoMo number (Rwanda)', kind: 'text' as const },
        { key: 'momo_name', label: 'MoMo name shown', kind: 'text' as const },
      ],
    },
  ];
  return <SettingsForm values={settings as unknown as Record<string, unknown>} fields={fields} courses={list} />;
}

// ------------------------------------------------------------------ staff
async function Staff() {
  const admin = createAdminClient();
  const { data: staff } = await admin.from('staff_roles').select('*').order('created_at');
  return (
    <div className="space-y-6">
      <p className="text-sm text-ink/65">Reviewers review and award scholarship applications at juainstitute.tech/review. Admins there also see payments, the fund, referrals, the funnel and settings. Only you see the rest of the admin panel.</p>
      <ul className="divide-y divide-border rounded-3xl border border-border bg-white text-sm">
        {(staff ?? []).map((s) => (
          <li key={s.email} className="flex items-center justify-between gap-2 px-4 py-3">
            <span>
              <b>{s.email}</b> · {s.role}
            </span>
            <Act body={{ action: 'staff_remove', email: s.email }} label="Remove" tone="red" confirm={`Remove ${s.email}?`} />
          </li>
        ))}
        {!staff?.length && <li className="px-4 py-6 text-center text-ink/55">No other staff yet.</li>}
      </ul>
      <div className={card}>
        <MiniForm action="staff_add" submit="Add" fields={[{ name: 'email', label: 'Email', type: 'email' }, { name: 'role', label: 'Role', options: ['reviewer', 'admin'], value: 'reviewer' }]} />
      </div>
    </div>
  );
}


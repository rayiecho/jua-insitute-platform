import Link from 'next/link';
import { UrlPager } from '@/components/admin/Pager';
import { Badge, EmptyState, PageHeader, Panel, StatCard } from '@/components/admin/ui';
import { ActionForm } from '@/components/portal/ui';
import { field } from '@/components/portal/styles';
import { pageOf } from '@/lib/admin/paging';
import { assertAdminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { longDate } from '@/lib/portal/core';
import { COHORT, QUICK, TIERS, tierOf } from '@/content/programme';

export const dynamic = 'force-dynamic';
const STATUSES = ['received', 'reviewing', 'shortlisted', 'awarded', 'admitted', 'waitlisted', 'declined', 'disqualified', 'withdrawn'];
const TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral' | 'dark'> = { received: 'amber', reviewing: 'amber', shortlisted: 'dark', awarded: 'green', admitted: 'green', waitlisted: 'neutral', declined: 'red', disqualified: 'red', withdrawn: 'neutral' };

type App = {
  id: string; name: string; email: string; phone: string | null; age: number | null; location: string | null; situation: string | null;
  quick: Record<string, string>; suggested: string; requested: string; pay_plan: string | null; mission: string; commitment: string;
  voice_path: string | null; status: string; award: string | null; repeat_attempts: number; note: string | null; created_at: string;
};

const answer = (key: string, v: string) => (QUICK.find((q) => q.key === key)?.a as readonly { v: string; l: string }[] | undefined)?.find((a) => a.v === v)?.l ?? v;
const digits = (p: string | null) => (p ?? '').replace(/\D/g, '').slice(-9);

/** Applications to the Jua Programme, from /programme. Staff decide the place and any scholarship. */
export default async function ProgrammeApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await assertAdminPage();
  const sp = await searchParams;
  const show = sp.show ?? 'all';
  const admin = createAdminClient();
  const { data, error } = await admin.from('programme_applications').select('*').eq('cohort', COHORT.key).order('created_at', { ascending: true }).limit(3000);
  const all = (data ?? []) as App[];
  const { items, pager } = pageOf(show === 'all' ? all : all.filter((a) => a.status === show), sp, '', 10);
  const voices = new Map<string, string>();
  await Promise.all(
    items
      .filter((a) => a.voice_path)
      .map(async (a) => {
        const { data: s } = await admin.storage.from('scholarship-voice').createSignedUrl(a.voice_path!, 3600);
        if (s?.signedUrl) voices.set(a.id, s.signedUrl);
      }),
  );
  // The same phone on more than one application is worth a look (phones are often shared, so it is not proof).
  const phones = new Map<string, number>();
  for (const a of all) if (digits(a.phone)) phones.set(digits(a.phone), (phones.get(digits(a.phone)) ?? 0) + 1);
  const now = new Date().getTime();
  const given = (k: string) => all.filter((a) => a.award === k && ['awarded', 'admitted'].includes(a.status)).length;

  return (
    <div className="w-full max-w-5xl">
      <PageHeader
        title="Programme applications"
        description={
          <>
            {COHORT.name}, from{' '}
            <a href="/programme" target="_blank" className="text-tan underline">
              juainstitute.tech/programme
            </a>
            . Applications close {COHORT.closesLabel}; promised: a decision within 24–72 hours for financial aid. Choose the award and status, tick “Email the decision” and save.
          </>
        }
      />
      {error && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">The table is not set up yet. Run 0029_programme_applications.sql in the Supabase SQL editor.</p>}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Applications" value={all.length} sublabel={`${all.filter((a) => ['received', 'reviewing'].includes(a.status)).length} waiting`} tone="dark" />
        {TIERS.map((t) => (
          <StatCard key={t.key} label={t.name.replace('Jua Foundation ', '')} value={`${given(t.key)} / ${t.places}`} sublabel={`${all.filter((a) => a.requested === t.key).length} asked for it`} />
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {['all', ...STATUSES].map((s) => (
          <Link key={s} href={s === 'all' ? '/admin/programme' : `/admin/programme?show=${s}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${show === s ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {s} <span className="opacity-60">{s === 'all' ? all.length : all.filter((a) => a.status === s).length}</span>
          </Link>
        ))}
      </div>
      <div className="space-y-4">
        {items.map((a) => {
          const hours = (now - new Date(a.created_at).getTime()) / 3_600_000;
          return (
            <Panel
              key={a.id}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {a.name}
                  <Badge tone={TONE[a.status]}>{a.status}</Badge>
                  {a.repeat_attempts > 0 && <Badge tone="red">Tried to apply again ×{a.repeat_attempts}</Badge>}
                  {(phones.get(digits(a.phone)) ?? 0) > 1 && <Badge tone="amber">Phone used on {phones.get(digits(a.phone))} applications</Badge>}
                  {['received', 'reviewing'].includes(a.status) && a.requested !== 'self' && hours > 48 && <Badge tone="red">{Math.floor(hours)} h waiting</Badge>}
                </span>
              }
              action={<span className="text-xs text-ink/50">{longDate(a.created_at)}</span>}
            >
              <p className="text-sm text-ink/70">
                <a href={`mailto:${a.email}`} className="text-tan">
                  {a.email}
                </a>
                {[a.phone, a.age && `${a.age} years`, a.location, a.situation].filter(Boolean).map((x) => ` · ${x}`).join('')}
              </p>
              <p className="mt-2 text-sm">
                Asked for <b>{tierOf(a.requested)?.name}</b>
                {a.pay_plan === 'two' ? ' (2 instalments)' : ''}
                {a.requested !== a.suggested && <span className="text-ink/60"> · suggested: {tierOf(a.suggested)?.name}</span>}
              </p>
              <ul className="mt-2 grid gap-1 text-sm text-ink/65 sm:grid-cols-2">
                {QUICK.map((q) => (
                  <li key={q.key}>
                    <span className="text-ink/45">{q.q}</span> {answer(q.key, a.quick?.[q.key] ?? '')}
                  </li>
                ))}
              </ul>
              <p className="mt-3 whitespace-pre-line text-ink/85">
                <b>Mission: </b>
                {a.mission || <i className="text-ink/50">(voice note)</i>}
              </p>
              {voices.get(a.id) && <audio controls preload="none" src={voices.get(a.id)} className="mt-2 w-full max-w-md" />}
              <p className="mt-2 whitespace-pre-line text-ink/85">
                <b>Commitment: </b>
                {a.commitment}
              </p>
              <div className="mt-4 border-t border-border pt-4">
                <ActionForm url="/api/admin/portal" action="programme" extra={{ id: a.id }} submit="Save" keep className="grid gap-3 sm:grid-cols-[160px_220px_1fr]">
                  <select name="status" defaultValue={a.status} aria-label="Status" className={`${field} capitalize`}>
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <select name="award" defaultValue={a.award ?? a.requested} aria-label="Award" className={field}>
                    {TIERS.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.name.replace('Jua Foundation ', '')}
                      </option>
                    ))}
                  </select>
                  <input name="note" aria-label="Staff note" placeholder="Staff note (the applicant does not see it)" defaultValue={a.note ?? ''} className={field} />
                  <label className="flex items-center gap-2 text-sm text-ink/75 sm:col-span-3">
                    <input type="checkbox" name="email" className="accent-amber" /> Email the decision (for awarded, admitted, waitlisted, declined or disqualified)
                  </label>
                </ActionForm>
              </div>
            </Panel>
          );
        })}
        {!items.length && !error && <EmptyState title="No applications here" text="They arrive from juainstitute.tech/programme." />}
      </div>
      <UrlPager {...pager} noun="applications" boxed />
    </div>
  );
}

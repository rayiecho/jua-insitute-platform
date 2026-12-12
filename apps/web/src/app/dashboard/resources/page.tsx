import Link from 'next/link';
import { portalLearner } from '@/lib/portal/core';
import { ResourceBlock } from '@/components/lesson/ResourceBlock';
import type { ResourceKind } from '@/lib/learn/blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Resources · Jua' };

const KINDS: [string, string][] = [
  ['all', 'All'],
  ['video', 'Videos'],
  ['pdf', 'PDFs'],
  ['audio', 'Audio'],
  ['image', 'Pictures'],
  ['document', 'Documents'],
];
const asKind = (k: string): ResourceKind => (['video', 'pdf', 'audio', 'image'].includes(k) ? (k as ResourceKind) : 'document');

/** Resources: the videos, PDFs and guides staff share for the learner's programmes. */
export default async function ResourcesPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string; course?: string }> }) {
  const { admin, learner } = await portalLearner('/dashboard/resources');
  const sp = await searchParams;
  const kind = KINDS.some(([k]) => k === sp.kind) ? sp.kind! : 'all';
  const q = (sp.q ?? '').trim().slice(0, 80);
  const { data: enr } = await admin.from('enrollments').select('course_id, course:courses(id, title)').eq('user_id', learner.id);
  const mine = (enr ?? []).map((e) => e.course_id as string);
  let query = admin.from('media_assets').select('id, url, title, kind, size_bytes, course_id, created_at, tags').eq('in_library', true).order('created_at', { ascending: false }).limit(200);
  query = mine.length ? query.or(`course_id.is.null,course_id.in.(${mine.join(',')})`) : query.is('course_id', null);
  if (kind !== 'all') query = query.eq('kind', kind);
  if (q) query = query.ilike('title', `%${q.replace(/[%_]/g, '')}%`);
  const { data, error } = await query;
  const courses = new Map((enr ?? []).map((e) => [e.course_id as string, ((Array.isArray(e.course) ? e.course[0] : e.course) as { title: string } | null)?.title ?? '']));
  const list = (data ?? []).filter((a) => !sp.course || a.course_id === sp.course);
  const link = (o: Record<string, string>) => `/dashboard/resources?${new URLSearchParams({ ...(kind !== 'all' ? { kind } : {}), ...(q ? { q } : {}), ...(sp.course ? { course: sp.course } : {}), ...o })}`;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-semibold text-ink">Resources</h1>
      <p className="mt-1 text-ink/60">Videos, PDFs and guides for your programmes. Watch or read them here, or download them to keep.</p>
      <form className="mt-6 flex flex-wrap items-center gap-2" action="/dashboard/resources">
        <input name="q" defaultValue={q} placeholder="Search resources" className="min-w-[14rem] flex-1 rounded-full border-2 border-border bg-white px-5 py-2.5 outline-none focus:border-gold" />
        {kind !== 'all' && <input type="hidden" name="kind" value={kind} />}
        <button className="rounded-full bg-ink px-5 py-2.5 font-semibold text-white">Search</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {KINDS.map(([k, l]) => (
          <Link key={k} href={link({ kind: k === 'all' ? '' : k })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${kind === k ? 'bg-ink text-white' : 'bg-white text-ink/70 ring-1 ring-border'}`}>
            {l}
          </Link>
        ))}
        {[...courses].map(([id, t]) => (
          <Link key={id} href={link({ course: sp.course === id ? '' : id })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${sp.course === id ? 'bg-gold text-ink' : 'bg-white text-ink/60 ring-1 ring-border'}`}>
            {t}
          </Link>
        ))}
      </div>
      {error && <p className="mt-8 rounded-3xl bg-card p-6 text-ink/60">Resources are being set up.</p>}
      {!error && !list.length && <p className="mt-8 rounded-3xl bg-card p-8 text-center text-ink/60">{q || kind !== 'all' ? 'Nothing matches. Try another search.' : 'Resources for your programmes appear here as your facilitators add them.'}</p>}
      <div className="mt-6 grid gap-x-6 md:grid-cols-2">
        {list.map((a) => (
          <div key={a.id}>
            <ResourceBlock kind={asKind(a.kind)} url={a.url} title={a.title} note={[a.course_id ? courses.get(a.course_id) : 'All programmes', a.size_bytes ? `${(a.size_bytes / 1e6).toFixed(1)} MB` : ''].filter(Boolean).join(' · ')} />
          </div>
        ))}
      </div>
    </div>
  );
}

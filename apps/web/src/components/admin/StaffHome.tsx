import Link from 'next/link';
import { ROLES, PAGE_LABEL, type Access } from '@/lib/auth/roles';
import { staffCounts } from '@/lib/admin/counts';
import { facilitatorContext } from '@/lib/facilitator';

/** The home page for staff who are not the super admin: one card per role, with a tab for each of its pages. */
export async function StaffHome({ access }: { access: Access }) {
  const counts = await staffCounts();
  const fac = access.roles.includes('facilitator') ? await facilitatorContext() : null;
  let teach: [string, string, number][] = [];
  if (fac?.allowed) {
    const { admin, me, courseIds } = fac;
    const [{ count: asked }, { count: essays }] = await Promise.all([
      me ? admin.from('bookings').select('id', { count: 'exact', head: true }).eq('facilitator_id', me.id).eq('status', 'requested').gte('starts_at', new Date().toISOString()) : Promise.resolve({ count: 0 }),
      courseIds.length ? admin.from('lesson_essays').select('id, node:curriculum_nodes!inner(course_id)', { count: 'exact', head: true }).eq('status', 'submitted').in('node.course_id', courseIds) : Promise.resolve({ count: 0 }),
    ]);
    teach = [
      ['/facilitator', 'Today', 0],
      ['/facilitator/learners', 'My learners', 0],
      ['/facilitator/office-hours', 'Office hours', asked ?? 0],
      ['/facilitator/classes', 'Classes & notes', 0],
      ['/facilitator/essays', 'Marking', essays ?? 0],
      ['/facilitator/messages', 'Messages', 0],
      ['/facilitator/profile', 'My profile', 0],
    ];
  }
  const name = access.name?.split(' ')[0];
  const waiting = access.roles.flatMap((r) => (r === 'facilitator' ? teach.map((t) => t[2]) : (ROLES[r].pages as readonly string[]).map((p) => counts[p] ?? 0))).reduce((a, b) => a + b, 0);
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section className="rounded-[2rem] bg-ink p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Nairobi' })}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Hello{name ? `, ${name}` : ''}</h1>
        <p className="mt-2 text-white/75">
          {waiting ? `${waiting} thing${waiting === 1 ? '' : 's'} waiting for you across your work.` : 'Nothing waiting right now.'} You have {access.roles.length} role{access.roles.length === 1 ? '' : 's'}:{' '}
          {access.roles.map((r) => ROLES[r].label).join(', ')}.
        </p>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        {access.roles.map((r) => {
          const tabs: [string, string, number][] = r === 'facilitator' ? teach : (ROLES[r].pages as readonly string[]).map((p) => [p, PAGE_LABEL[p] ?? p, counts[p] ?? 0]);
          return (
            <section key={r} className="flex flex-col rounded-3xl border border-border bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tan">Your role</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">{ROLES[r].label}</h2>
              <p className="mt-1 text-sm text-ink/60">{ROLES[r].about}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {tabs.map(([href, label, n]) => (
                  <Link key={href} href={href} className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-ink ring-1 ring-border transition hover:bg-gold/20 hover:ring-gold">
                    {label}
                    {n > 0 && <span className="rounded-full bg-gold px-1.5 text-[0.7rem] font-bold text-ink">{n}</span>}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <p className="text-sm text-ink/55">
        Deleted something by mistake? It is in the{' '}
        <Link href="/admin/recycle-bin" className="font-semibold text-tan hover:text-ink">
          Recycle bin
        </Link>
        , where you can restore it.
      </p>
    </div>
  );
}

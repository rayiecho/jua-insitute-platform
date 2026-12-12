import Link from 'next/link';
import { redirect } from 'next/navigation';
import { facilitatorContext } from '@/lib/facilitator';
import { FacilitatorShell } from '@/components/facilitator/FacilitatorShell';
import { btn } from '@/components/portal/styles';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Facilitator dashboard · Jua Institute', robots: { index: false } };

/** The facilitator dashboard: for Jua facilitators (and Learning & support staff). */
export default async function FacilitatorLayout({ children }: { children: React.ReactNode }) {
  const ctx = await facilitatorContext();
  if (!ctx) redirect('/login?next=/facilitator');
  if (!ctx.allowed)
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-card px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink">This page is for Jua facilitators</h1>
        <p className="max-w-md text-ink/65">You are signed in as {ctx.user.email}. If you are on the team, sign in with the email address Jua has for you.</p>
        <Link href="/volunteer" className={btn}>
          Apply to join the team
        </Link>
      </main>
    );
  const { admin, me, courseIds } = ctx;
  const [{ count: asked }, { count: essays }] = await Promise.all([
    me ? admin.from('bookings').select('id', { count: 'exact', head: true }).eq('facilitator_id', me.id).eq('status', 'requested').gte('starts_at', new Date().toISOString()) : Promise.resolve({ count: 0 }),
    courseIds.length ? admin.from('lesson_essays').select('id, node:curriculum_nodes!inner(course_id)', { count: 'exact', head: true }).eq('status', 'submitted').in('node.course_id', courseIds) : Promise.resolve({ count: 0 }),
  ]);
  return (
    <FacilitatorShell name={me?.name ?? ctx.user.email ?? ''} role={me?.role ?? 'Staff'} programmes={ctx.seeAll ? ['All programmes'] : ctx.courses.map((c) => c.title)} counts={{ '/facilitator/office-hours': asked ?? 0, '/facilitator/essays': essays ?? 0 }}>
      {children}
    </FacilitatorShell>
  );
}

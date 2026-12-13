import { redirect } from 'next/navigation';
import { facilitatorContext } from '@/lib/facilitator';
import { staffAccess } from '@/lib/auth/guards';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Facilitator · Jua Institute', robots: { index: false } };

/** The facilitator area, inside the staff website (admins.juainstitute.tech): for facilitators, and Learning & support staff. */
export default async function FacilitatorLayout({ children }: { children: React.ReactNode }) {
  const ctx = await facilitatorContext();
  if (!ctx || !ctx.allowed) redirect('/admin/login');
  const access = await staffAccess(ctx.user.email);
  const { admin, me, courseIds } = ctx;
  const [{ count: asked }, { count: essays }, { count: work }] = await Promise.all([
    me ? admin.from('bookings').select('id', { count: 'exact', head: true }).eq('facilitator_id', me.id).eq('status', 'requested').gte('starts_at', new Date().toISOString()) : Promise.resolve({ count: 0 }),
    courseIds.length ? admin.from('lesson_essays').select('id, node:curriculum_nodes!inner(course_id)', { count: 'exact', head: true }).eq('status', 'submitted').in('node.course_id', courseIds) : Promise.resolve({ count: 0 }),
    courseIds.length ? admin.from('lesson_submissions').select('id, node:curriculum_nodes!inner(course_id)', { count: 'exact', head: true }).eq('status', 'submitted').in('node.course_id', courseIds) : Promise.resolve({ count: 0 }),
  ]);
  return (
    <AdminShell email={ctx.user.email ?? ''} access={access ?? { email: ctx.user.email ?? '', super: false, roles: ['facilitator'], name: me?.name ?? null }} counts={{ '/facilitator/office-hours': asked ?? 0, '/facilitator/essays': (essays ?? 0) + (work ?? 0) }}>
      {children}
    </AdminShell>
  );
}

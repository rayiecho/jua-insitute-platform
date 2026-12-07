import { NextResponse } from 'next/server';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionUser, isAdmin } from './guards';

/**
 * Staff roles for scholarships and access: the owner and anyone with role "admin" can do
 * everything; a "reviewer" can review and award scholarship applications (at /review).
 */
export type StaffRole = 'admin' | 'reviewer';

export async function staffRole(email: string | null | undefined): Promise<StaffRole | null> {
  if (!email) return null;
  if (isAdmin(email)) return 'admin';
  const { data, error } = await createAdminClient().from('staff_roles').select('role').eq('email', email.toLowerCase()).maybeSingle();
  if (error) return null;
  return (data?.role as StaffRole | undefined) ?? null;
}

/** For API routes: a signed-in staff member with one of these roles. */
export async function requireStaff(roles: StaffRole[] = ['admin']) {
  const user = await getSessionUser();
  if (!user) return { user: null, role: null, denied: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) } as const;
  const role = await staffRole(user.email);
  if (!role || !roles.includes(role)) return { user: null, role: null, denied: NextResponse.json({ error: 'Not authorized.' }, { status: 403 }) } as const;
  return { user, role, denied: null } as const;
}

/** For pages: the same check; anyone else sees "not found". */
export async function assertStaffPage(roles: StaffRole[] = ['admin', 'reviewer']) {
  const user = await getSessionUser();
  const role = user ? await staffRole(user.email) : null;
  if (!user || !role || !roles.includes(role)) notFound();
  return { user: user!, role: role! };
}

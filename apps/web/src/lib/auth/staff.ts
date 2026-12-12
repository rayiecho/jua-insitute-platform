import { NextResponse } from 'next/server';
import { notFound } from 'next/navigation';
import { getSessionUser, staffAccess } from './guards';

/**
 * Scholarship roles (Access & scholarships, /review): "admin" is the super admin or anyone in
 * Admissions & aid or Finance (payments are checked there); "reviewer" reviews and scores
 * applications at /review. Built on the staff roles in lib/auth/roles.ts.
 */
export type StaffRole = 'admin' | 'reviewer';

export async function staffRole(email: string | null | undefined): Promise<StaffRole | null> {
  const a = await staffAccess(email);
  if (!a) return null;
  if (a.super || a.roles.includes('admissions') || a.roles.includes('finance')) return 'admin';
  return a.roles.includes('reviewer') ? 'reviewer' : null;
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

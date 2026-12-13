import { NextResponse } from 'next/server';
import { getSessionUser, isAdmin, VIEW_AS_COOKIE } from '@/lib/auth/guards';
import { isRole } from '@/lib/auth/roles';

/** The super admin looks at the staff area as one role sees it, or switches back. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  // The real account, not the role being viewed: only the super admin can switch.
  if (!user || !isAdmin(user.email)) return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { role?: string };
  const res = NextResponse.json({ ok: true });
  if (isRole(b.role)) res.cookies.set(VIEW_AS_COOKIE, b.role, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 8 });
  else res.cookies.delete(VIEW_AS_COOKIE);
  return res;
}

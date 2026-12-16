'use client';

/**
 * Sign-in from the browser, through Jua's own /api/auth/* routes. They answer the same way whichever
 * sign-in system runs behind them (Jua's own on Cloudflare, or Supabase before the move), so no
 * component talks to the sign-in service directly.
 */
export type SessionUser = { id: string; email: string | null; user_metadata: Record<string, unknown> };
const EVENT = 'jua-auth';

async function call(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; user?: SessionUser | null };
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

/** Emails a sign-in code. Names are kept for a new account. */
export async function sendSignInCode(email: string, names?: { first_name?: string; last_name?: string }) {
  await call('/api/auth/code', { email, ...(names ?? {}) });
}

/** Checks the code; on success this browser is signed in. */
export async function verifySignInCode(email: string, code: string) {
  const r = await call('/api/auth/verify', { email, code });
  window.dispatchEvent(new Event(EVENT));
  return r.user ?? null;
}

export async function signOut() {
  await call('/api/auth/signout', {}).catch(() => undefined);
  window.dispatchEvent(new Event(EVENT));
}

/** Who is signed in on this browser (null if nobody). Asks the server only when a sign-in cookie is there. */
export async function currentUser(): Promise<SessionUser | null> {
  if (!/(^|;\s*)(jua_in=1|sb-[a-z0-9]+-auth-token)/.test(document.cookie)) return null;
  try {
    return (await call('/api/auth/session')).user ?? null;
  } catch {
    return null;
  }
}

/** Calls `fn` with the signed-in user now and whenever this tab signs in or out. Returns a stop function. */
export function watchUser(fn: (u: SessionUser | null) => void) {
  let live = true;
  const check = () => void currentUser().then((u) => live && fn(u));
  check();
  window.addEventListener(EVENT, check);
  return () => {
    live = false;
    window.removeEventListener(EVENT, check);
  };
}

/** Sends the browser to Google sign-in (the return address is kept in the auth_next cookie by the caller). */
export function startGoogleSignIn() {
  // A full page load: /auth/google is a server route that redirects to Google, not a page.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign('/auth/google');
}

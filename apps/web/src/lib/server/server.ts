import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { cookieDomainFor } from './cookie-domain';
import type { AuthUser } from '@/lib/db/types';
import { SESSION_COOKIE, endSession, setSessionCookies, userForToken } from '@/lib/auth/jua';

/** Who is signed in, from Jua's session cookie (looked up once per request). */
const juaUser = cache(async (token: string | undefined): Promise<AuthUser | null> => userForToken(token).catch(() => null));

/**
 * For Server Components and Route Handlers: who is signed in on this browser (lib/auth/jua.ts), with the
 * calls the app makes — auth.getUser(), auth.getSession(), auth.signOut().
 * (The name is kept from before, so the pages that use it did not have to change.)
 */
export async function createServerSupabaseClient() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const auth = {
    async getUser() {
      const user = await juaUser(token);
      return { data: { user }, error: user ? null : { name: 'AuthSessionMissingError', message: 'Auth session missing!', status: 400 } };
    },
    async getSession() {
      const user = await juaUser(token);
      return { data: { session: user ? { user, access_token: '', refresh_token: '', expires_in: 0, token_type: 'bearer' } : null }, error: null };
    },
    async signOut() {
      await endSession(token).catch(() => undefined);
      try {
        setSessionCookies(store, cookieDomainFor((await headers()).get('host')), null);
      } catch {
        // Server Components cannot change cookies; /api/auth/signout does it there.
      }
      return { error: null };
    },
  };
  return { auth };
}

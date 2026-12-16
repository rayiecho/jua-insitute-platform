import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { cookieDomainFor } from './cookie-domain';
import { onCloudflareStore } from './admin';
import { SESSION_COOKIE, endSession, setSessionCookies, userForToken } from '@/lib/auth/jua';

/** On Cloudflare: who is signed in, from Jua's own session cookie (looked up once per request). */
const juaUser = cache(async (token: string | undefined): Promise<User | null> => userForToken(token).catch(() => null));

/** The sign-in calls the app makes on the server, answered by Jua's own sessions (lib/auth/jua.ts). */
async function juaAuthClient(): Promise<SupabaseClient> {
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
  return { auth } as unknown as SupabaseClient;
}

// For Server Components / Route Handlers — reads/writes the real auth
// session via cookies. Server Components can't set cookies (Next.js
// restriction), so the try/catch below is expected there; middleware.ts is
// what actually keeps the session refreshed in that case.
export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  if (onCloudflareStore()) return juaAuthClient();
  const cookieStore = await cookies();
  const domain = cookieDomainFor((await headers()).get('host'));

  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: domain ? { domain } : undefined,
    // A Supabase that does not answer must not hang the page: give up after 10 seconds.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10_000) }) },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component — middleware.ts handles refresh instead.
        }
      },
    },
  });
}

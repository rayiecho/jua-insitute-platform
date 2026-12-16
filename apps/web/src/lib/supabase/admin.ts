import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { clientFor, type D1 } from '@/lib/db/d1';
import { files } from '@/lib/files';
import { deleteUser, ensureUser, listUsers, userByEmail } from '@/lib/auth/jua';

/** Every database call gives up after 20 seconds, so a stuck connection never hangs a page (it shows the error page instead). */
const timedFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(20_000) });

/** Supabase's auth.admin calls the app makes, on Jua's own sign-in tables. */
const authAdmin = {
  async createUser(o: { email: string; email_confirm?: boolean; user_metadata?: Record<string, unknown> }) {
    try {
      if (await userByEmail(o.email)) return { data: { user: null }, error: { message: 'A user with this email address has already been registered', status: 422 } };
      const { user } = await ensureUser(o.email, o.user_metadata ?? {}, o.email_confirm !== false);
      return { data: { user }, error: null };
    } catch (e) {
      return { data: { user: null }, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
  async listUsers(o: { page?: number; perPage?: number } = {}) {
    try {
      return { data: { users: await listUsers(Math.max(1, o.page ?? 1), Math.min(1000, o.perPage ?? 50)) }, error: null };
    } catch (e) {
      return { data: { users: [] }, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
  async deleteUser(id: string) {
    try {
      await deleteUser(id);
      return { data: {}, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
};

type CfEnv = { JUA_STORE?: string; DB?: D1 };
function cfEnv(): CfEnv | null {
  try {
    return getCloudflareContext().env as unknown as CfEnv;
  } catch {
    return null;
  }
}

/** True once Jua runs on Cloudflare's database and files (the JUA_STORE setting is "cloudflare"). */
export function onCloudflareStore() {
  const e = cfEnv();
  return e?.JUA_STORE === 'cloudflare' && Boolean(e.DB);
}

// Server-only client that bypasses RLS by design. Only import this from Route Handlers / Server
// Actions, never from client code. On Cloudflare it is D1 + R2 with the same calls (from, rpc, storage).
export function createAdminClient(): SupabaseClient {
  const e = cfEnv();
  if (e?.JUA_STORE === 'cloudflare' && e.DB) {
    return Object.assign(clientFor(e.DB), { storage: files, auth: { admin: authAdmin } }) as unknown as SupabaseClient;
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  });
}

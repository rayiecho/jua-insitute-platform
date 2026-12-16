import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { clientFor, type D1 } from '@/lib/db/d1';
import { files } from '@/lib/files';

/** Every database call gives up after 20 seconds, so a stuck connection never hangs a page (it shows the error page instead). */
const timedFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(20_000) });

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
    return Object.assign(clientFor(e.DB), { storage: files }) as unknown as SupabaseClient;
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  });
}

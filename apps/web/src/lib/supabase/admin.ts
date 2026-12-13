import { createClient } from '@supabase/supabase-js';

/** Every database call gives up after 20 seconds, so a stuck connection never hangs a page (it shows the error page instead). */
const timedFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(20_000) });

// Server-only client using the service-role key — bypasses RLS by design.
// Only import this from Route Handlers / Server Actions, never from client code.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  });
}

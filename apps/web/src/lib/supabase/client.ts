'use client';

import { createBrowserClient } from '@supabase/ssr';
import { cookieDomainFor } from './cookie-domain';

// For Client Components — the real auth session (email OTP sign-in,
// sign-out) lives here, not in localStorage like the old learner.ts stand-in.
export function createBrowserSupabaseClient() {
  // Shared with elearn.juainstitute.tech (lib/supabase/cookie-domain.ts).
  const domain = typeof window === 'undefined' ? undefined : cookieDomainFor(window.location.hostname);
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, domain ? { cookieOptions: { domain } } : undefined);
}

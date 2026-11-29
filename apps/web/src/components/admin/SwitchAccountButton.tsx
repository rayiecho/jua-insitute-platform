'use client';

import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

/** Signs the current (non-staff) account out and reloads the staff sign-in form. */
export function SwitchAccountButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await createBrowserSupabaseClient().auth.signOut();
        router.refresh();
      }}
      className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
    >
      Sign out and use the staff email
    </button>
  );
}

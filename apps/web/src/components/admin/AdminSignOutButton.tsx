'use client';

import { useRouter } from 'next/navigation';
import { signOut } from '@/lib/auth/browser';

export function AdminSignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        await signOut();
        router.push('/admin/login');
      }}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
    >
      Sign out
    </button>
  );
}

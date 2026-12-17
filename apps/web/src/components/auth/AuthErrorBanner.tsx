'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

// Shows a sign-in failure passed back in the address (?authError=…, e.g. from Google sign-in) on
// screen, so it is never silently swallowed and the person can see what went wrong.
export function AuthErrorBanner() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const authError = searchParams.get('authError');
    if (!authError) return;
    setMessage(decodeURIComponent(authError));
    const params = new URLSearchParams(searchParams);
    params.delete('authError');
    const query = params.toString();
    router.replace(window.location.pathname + (query ? `?${query}` : ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  if (!message) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">
      {message}
      <button type="button" onClick={() => setMessage(null)} className="ml-3 underline">
        Dismiss
      </button>
    </div>
  );
}

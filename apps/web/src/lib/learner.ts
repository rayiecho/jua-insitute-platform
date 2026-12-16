'use client';

import { useEffect, useState } from 'react';
import { signOut as endSignIn } from './auth/browser';
import { clearOfflineData } from '@/components/app/AppRuntime';

export interface Learner {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

// Real auth session, not localStorage — replaces the old name/email stand-in.
// `loading` stays true until the initial session check resolves, so callers
// can distinguish "not signed in" from "haven't checked yet."
export function useLearnerSession(): { learner: Learner | null; loading: boolean; signOut: () => Promise<void> } {
  const [learner, setLearner] = useState<Learner | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadLearner() {
      try {
        const res = await fetch('/api/me');
        const data = await res.json();
        if (!cancelled) setLearner(data.learner);
      } catch {
        // Network hiccup, cold dev-server compile, etc. — fall through to
        // "not signed in" rather than hanging on "Checking your session…"
        // forever. A real session will resolve correctly on the next check.
        if (!cancelled) setLearner(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadLearner();

    // Signing in or out in this tab (lib/auth/browser.ts) loads the learner again.
    window.addEventListener('jua-auth', loadLearner);

    return () => {
      cancelled = true;
      window.removeEventListener('jua-auth', loadLearner);
    };
  }, []);

  async function signOut() {
    await endSignIn();
    // Shared hub computers: nothing of this learner stays on the device.
    await clearOfflineData();
    setLearner(null);
  }

  return { learner, loading, signOut };
}

'use client';

import { useEffect } from 'react';

/** Last line of defence: if even the page frame fails, show a plain, friendly page (it brings its own <html>). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Kept for staff (Admin → Learner issues; lib/learnerErrors.ts).
    const page = location.pathname;
    void fetch('/api/errors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ errors: [{ kind: 'crash', blocking: true, message: error.message, digest: error.digest, page }] }), keepalive: true }).catch(() => {});
  }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'Arial, sans-serif', background: '#fbf6ec', color: '#17140F' }}>
        <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <p style={{ color: '#8b6f47', fontWeight: 700, letterSpacing: 2, fontSize: 12 }}>JUA INSTITUTE</p>
          <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 30, margin: '8px 0' }}>Something went wrong.</h1>
          <p style={{ maxWidth: 420, opacity: 0.7 }}>Please try again in a moment. If it keeps happening, write to info@juainstitute.tech.</p>
          <button onClick={reset} style={{ marginTop: 24, background: '#E8A93C', border: 0, borderRadius: 999, padding: '12px 24px', fontWeight: 700, cursor: 'pointer' }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

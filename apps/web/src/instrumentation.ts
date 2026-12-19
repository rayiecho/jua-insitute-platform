import type { Instrumentation } from 'next';

// Next.js's own signals (not found, redirects, pages that must render on request): not errors.
const NOT_AN_ERROR = /^(NEXT_|DYNAMIC_SERVER_USAGE|BAILOUT_TO_CLIENT_SIDE_RENDERING)/;

/**
 * Errors on the server (a page or an API route that throws) are kept in app_errors for staff
 * (Admin → Learner issues, lib/learnerErrors.ts). The learner's crash report carries the same digest,
 * so the two are shown together. Never throws.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  try {
    const digest = typeof err === 'object' && err !== null && 'digest' in err ? String((err as { digest: unknown }).digest) : undefined;
    if (digest && NOT_AN_ERROR.test(digest)) return;
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const { recordError } = await import('@/lib/learnerErrors');
    const ua = request.headers['user-agent'];
    await recordError(
      createAdminClient(),
      {
        kind: 'server',
        message,
        digest,
        page: request.path,
        action: `${request.method} ${context.routePath} (${context.routeType})`,
        status: 500,
      },
      { ua: Array.isArray(ua) ? ua[0] : (ua ?? null) },
    );
  } catch (e) {
    console.error('server error not kept', (e as Error).message);
  }
};

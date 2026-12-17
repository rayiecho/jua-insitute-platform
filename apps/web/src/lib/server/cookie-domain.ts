/**
 * One sign-in for juainstitute.tech and elearn.juainstitute.tech: the auth cookies are set for the
 * parent domain, so a learner (or staff member) signed in on one is signed in on the other.
 * Other hosts (localhost, *.workers.dev) keep host-only cookies.
 */
export const SITE_HOST = 'juainstitute.tech';
export const APP_HOST = 'elearn.juainstitute.tech';
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const APP_ORIGIN = `https://${APP_HOST}`;
/** The staff website: the admin area, facilitators and scholarship reviewers, with one sign-in. */
export const ADMIN_HOST = 'admins.juainstitute.tech';
export const ADMIN_ORIGIN = `https://${ADMIN_HOST}`;

export function cookieDomainFor(host: string | null | undefined) {
  const h = (host ?? '').split(':')[0].toLowerCase();
  return h === SITE_HOST || h.endsWith(`.${SITE_HOST}`) ? `.${SITE_HOST}` : undefined;
}

/** Where a learner page lives: the learning app on production, the same host elsewhere (local, preview). */
export function appUrl(path: string) {
  return `${APP_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

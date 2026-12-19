/** The super admin: every part of the staff area. Safe to import in browser code. */
export const ADMIN_EMAIL = 'r.ayiecho@alustudent.com';
/** The founder's address on Jua's domain (mail forwards to the founder's Gmail): the same super admin. */
export const FOUNDER_EMAIL = 'regan@juainstitute.tech';
/** Every address that signs in as the super admin. ADMIN_EMAIL stays the one that gets staff alerts. */
export const ADMIN_EMAILS = [ADMIN_EMAIL, FOUNDER_EMAIL];

export const isAdminEmail = (email: string | null | undefined) => ADMIN_EMAILS.includes((email ?? '').toLowerCase());

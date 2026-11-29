/** The only account with staff (admin) access. Safe to import in browser code. */
export const ADMIN_EMAIL = 'r.ayiecho@alustudent.com';

export const isAdminEmail = (email: string | null | undefined) => (email ?? '').toLowerCase() === ADMIN_EMAIL;

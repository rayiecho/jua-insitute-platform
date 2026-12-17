import { getCloudflareContext } from '@opennextjs/cloudflare';
import { clientFor, type D1 } from '@/lib/db/d1';
import type { JuaDb } from '@/lib/db/types';
import { files } from '@/lib/files';
import { deleteUser, ensureUser, listUsers, userByEmail } from '@/lib/auth/jua';

/**
 * Jua's database and files for server code: Cloudflare D1 (binding DB) through lib/db's client, R2 files
 * (lib/files.ts) as `.storage`, and sign-in accounts (lib/auth/jua.ts) as `.auth.admin`.
 * Server-only, and it bypasses every access rule: check lib/auth/guards.ts first in any route that uses it.
 * (Named createAdminClient as before, so the many places that use it did not have to change.)
 */

/** Account calls the app makes (create, list, delete people who can sign in). */
const authAdmin = {
  async createUser(o: { email: string; email_confirm?: boolean; user_metadata?: Record<string, unknown> }) {
    try {
      if (await userByEmail(o.email)) return { data: { user: null }, error: { message: 'A user with this email address has already been registered', status: 422 } };
      const { user } = await ensureUser(o.email, o.user_metadata ?? {}, o.email_confirm !== false);
      return { data: { user }, error: null };
    } catch (e) {
      return { data: { user: null }, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
  async listUsers(o: { page?: number; perPage?: number } = {}) {
    try {
      return { data: { users: await listUsers(Math.max(1, o.page ?? 1), Math.min(1000, o.perPage ?? 50)) }, error: null };
    } catch (e) {
      return { data: { users: [] }, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
  async deleteUser(id: string) {
    try {
      await deleteUser(id);
      return { data: {}, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e), status: 500 } };
    }
  },
};

export function createAdminClient(): JuaDb {
  const db = (getCloudflareContext().env as unknown as { DB?: D1 }).DB;
  if (!db) throw new Error('The database is not connected here (D1 binding DB).');
  return Object.assign(clientFor(db), { storage: files, auth: { admin: authAdmin } }) as unknown as JuaDb;
}

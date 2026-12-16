// Copies Supabase Auth's users (id, email, times, metadata; never passwords or tokens) to <dir>/auth_users.json,
// for Jua's own sign-in (packages/d1/auth.sql). Read only.
//   node scripts/cloudflare/export-auth-users.mjs <dir>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = Object.fromEntries(
  fs.readFileSync(path.join(REPO, 'apps', 'web', '.env.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
);
const URL_ = (process.env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const dir = process.argv[2];

const users = [];
for (let page = 1; ; page++) {
  let data;
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${URL_}/auth/v1/admin/users?page=${page}&per_page=1000`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      data = await res.json();
      break;
    } catch (e) {
      if (i >= 10) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  const list = data.users ?? [];
  for (const u of list)
    users.push({
      id: u.id,
      email: (u.email ?? '').toLowerCase(),
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
      email_confirmed_at: u.email_confirmed_at ?? u.confirmed_at ?? null,
      user_metadata: u.user_metadata ?? {},
      app_metadata: { provider: u.app_metadata?.provider ?? 'email', providers: u.app_metadata?.providers ?? [] },
    });
  if (list.length < 1000) break;
}
const noEmail = users.filter((u) => !u.email).length;
fs.writeFileSync(path.join(dir, 'auth_users.json'), JSON.stringify(users.filter((u) => u.email)));
console.log(`${users.length} sign-in accounts${noEmail ? ` (${noEmail} without an email, left out)` : ''} → ${path.join(dir, 'auth_users.json')}`);

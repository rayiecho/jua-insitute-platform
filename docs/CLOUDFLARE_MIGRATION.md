# Moving Jua from Supabase to Cloudflare

Decided 16 December 2026: run everything on Cloudflare. Database → **D1**, files → **R2**, sign-in → **Jua's own** (in the website Worker), the agent's live updates → polling or a Durable Object. Goal: nothing breaks, and Supabase is cancelled cleanly before Cohort 1 (1 February 2027).

Cost: today Supabase Pro would be $25/month on top of Cloudflare's $5 Workers plan. After the move, about $5–6/month in total (D1 and Durable Objects inside the Workers plan; R2 10 GB free then $0.0185/GB, downloads always free).

## What Supabase does today (inventory, 16 Dec)

- **Database**: 100 tables and views, 123 relationships, used from about 216 website files, the AI tutor agent, the video builder, the email worker and the content scripts. Query style used: filters (eq 972×, in, gte, lt, not, or, ilike…), order, limit, range, single/maybeSingle, insert/update/upsert/delete, `count: 'exact'` (51×), about 100 joined reads (`course:courses(title)`, `!inner`, filters on joined columns), one full-text search (tutor knowledge).
- **Functions**: `add_voice_seconds`, `add_tutor_seconds` (used); `match_lesson_memories` (unused: the embeddings pipeline is switched off).
- **Sign-in**: email codes (signInWithOtp / verifyOtp), Google, sessions in cookies, `getUser` on the server, staff and admin access, admin create/delete user.
- **Files**: buckets `lesson-videos` (lesson videos, Ad studio), `scholarship-voice` (voice essays, guardian documents), `inbox-attachments` (email attachments). Signed upload links for the browser.
- **Live updates**: the agent listens to `student_assignments_progress` changes for one learner.

## The approach

1. **A drop-in client** (`lib/db`): the same query calls the code already uses (`admin.from('x').select(...).eq(...)`), translated to SQL for D1, with joins, counts, upserts and JSON/boolean/array columns handled. Most files then need no change, only the import.
2. **Schema**: generated from Supabase's live schema (types, defaults, primary keys, relationships) plus unique constraints and indexes from the migrations.
3. **Data API**: a small authenticated endpoint on the website, so the agent, video builder, email worker and scripts use the same client over HTTPS instead of Supabase.
4. **Sign-in**: Jua's own email codes (sent by the existing email service), Google sign-in, signed session cookies, the same user ids, so every account and its progress carry over. A browser signed in with Supabase is moved to a Jua session on its next visit (its Supabase sign-in is checked with Supabase's public key), so nobody has to sign in again.
5. **Files**: R2 buckets with the same paths; signed uploads through the website; old links redirected.
6. **Checker**: real queries run against both Supabase and D1 on a copy of the data; every difference fixed before the switch.

## Steps (each tested before the next)

| # | Step | Status (16 Dec 2026) |
|---|---|---|
| 0 | Inventory and plan | done (this document) |
| 1 | D1 schema from the live schema | done: 100 tables, relationships, unique rules, indexes, defaults (`packages/d1/schema.sql`) + sign-in tables (`packages/d1/auth.sql`) |
| 2 | The drop-in client + tests | done: `lib/db/query.ts`; 25 read cases agree with Supabase (`parity.ts`), 23 write tests pass (`writes-test.ts`) |
| 3 | Copy data Supabase → D1 (repeatable) | done: `export-supabase.mjs` + `export-auth-users.mjs` → `to-d1-sql.mjs`; `jua-db` loaded, every table's count matches (13,633 rows incl. 11 sign-in accounts) |
| 4 | Files → R2 (repeatable copy) | copying: `list-storage.mjs` + `copy-storage.mjs` (~1 GB, 941 files). Public files → `jua-learning-media/lesson-videos/…` (media.juainstitute.tech); voice notes and email attachments → new private bucket `jua-private-files`. Links in the data are rewritten during the import. |
| 5 | Jua's own sign-in | done, tested on a preview: email codes (SES), sessions, sign-out, staff pages; Google sign-in built (needs the Google client, see below) |
| 6 | Agent, video builder, email worker, scripts | done in code, each switches by a setting: agent and video builder use `/api/internal/db` + `/api/internal/files` (key `JUA_INTERNAL_KEY`); the email worker writes to D1 and R2 directly (`STORE`); the agent checks the learner's latest save every 2.5 s instead of Supabase realtime |
| 7 | Full test on a preview with a fresh data copy | done once (16 Dec): public pages, sign-in, all staff pages, internal API, files. Repeat right before the switch. |
| 8 | Switch (quiet night) | runbook below |
| 9 | Keep Supabase one week as fallback, then cancel | after the switch |

## How the switch works

Everything reads the setting `JUA_STORE` on the website Worker:
- not set → Supabase (as today);
- `cloudflare` → D1 database `jua-db`, R2 files, Jua's own sign-in.

The same code runs both ways, so switching back is the same step in reverse (until Supabase is cancelled).

## Before the switch (needs the owner)

1. **Google sign-in**: in Google Cloud, an OAuth client (type Web) with these Authorized redirect URIs:
   `https://juainstitute.tech/auth/google/callback`, `https://elearn.juainstitute.tech/auth/google/callback`,
   `https://admins.juainstitute.tech/auth/google/callback`. Its ID and secret go into the Worker secrets
   `GOOGLE_SIGNIN_CLIENT_ID` / `GOOGLE_SIGNIN_CLIENT_SECRET`. Until then, sign-in by email code works and the Google button shows an error.
2. A quiet evening agreed for the switch (about one hour).

## Runbook (the switch)

1. Announce nothing; pick a quiet hour. Pause the admin team's edits for the hour.
2. Final file copy: `node scripts/cloudflare/list-storage.mjs <dir>/storage.json` then `copy-storage.mjs` (only new files are copied).
3. Final data copy: `export-supabase.mjs <dir> --fresh`, `export-auth-users.mjs <dir>`, `to-d1-sql.mjs <dir> data.sql`,
   `wrangler d1 execute jua-db --remote --file data.sql`; check every table's count.
4. Website: set `JUA_STORE=cloudflare` (in `wrangler.jsonc` vars), push to master (CI deploys), or upload + deploy the version.
5. Email worker: `STORE=cloudflare` in its `wrangler.jsonc`, deploy.
6. GitHub secrets `JUA_API_URL=https://juainstitute.tech` and `JUA_INTERNAL_KEY` (video and ad workflows).
7. Agent: `lk agent update-secrets` with `JUA_API_URL` and `JUA_INTERNAL_KEY`, then redeploy (Deploy agent workflow).
8. `apps/web/src/content/intro-video.json`: links to media.juainstitute.tech.
9. Check: sign in by code, a lesson, the admin inbox, an application, an email to info@, a voice note upload, an ad render, a tutor call.
10. Any serious problem: remove `JUA_STORE` (and `STORE`, the GitHub and agent settings) → back on Supabase within minutes. Rows written on D1 meanwhile are copied back by hand.

Rules: applications must never be lost (the switch copies the very last rows); every step can be rolled back until step 9.

## After the switch (16 Dec 2026, 18:24 UTC)

- **Backups**: every night at 01:00 UTC the whole database goes to `jua-private-files/backups/YYYY-MM-DD.json.gz` (30 days kept). On demand: `GET /api/cron/backup` with the internal key. Restore: `restore-backup.mjs` → `to-d1-sql.mjs` → `wrangler d1 execute jua-db --remote --file …` (tested 16 Dec: every row back). D1's own Time Travel (30 days) is a second safety net.
- **Monitor**: `apps/cron-worker` checks the website, learning app, staff site, database and media every 10 minutes, and reports failed jobs and backups. Alerts go to the staff Gmail through the email worker (from alerts@juainstitute.tech), so they arrive even when the website is down.

## Step 9: removing Supabase (branch `remove-supabase`, ready 17 Dec)

All Supabase code is gone on that branch: no Supabase packages, no Supabase settings, sign-in and data are Jua's own (D1, R2, lib/auth/jua.ts). Type names come from `apps/web/src/lib/db/types.ts`; `lib/supabase` is now `lib/server`. Tested: type checks (web, agent), write tests, full build (no Supabase code in the bundle), preview pages, sign-in check, database health.

On the day (after the fallback week, about 23 Dec):
1. Merge `remove-supabase` into master and push (deploys the web app, email worker, agent).
2. Remove the old settings: Worker secrets `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; email worker `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; agent (`lk agent update-secrets`) `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; GitHub secrets `SUPABASE_*`, `NEXT_PUBLIC_SUPABASE_*`.
3. Cancel the Supabase project (the owner).

Schema changes from now on are SQL for D1 (`wrangler d1 execute jua-db --remote --file …`, kept in `packages/d1/`); `packages/supabase/migrations` stays as the history of how the schema was built.

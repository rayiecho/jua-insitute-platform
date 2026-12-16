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
4. **Sign-in**: Jua's own email codes (sent by the existing email service), Google sign-in, signed session cookies, the same user ids, so every account and its progress carry over. Learners sign in once more after the switch.
5. **Files**: R2 buckets with the same paths; signed uploads through the website; old links redirected.
6. **Checker**: real queries run against both Supabase and D1 on a copy of the data; every difference fixed before the switch.

## Steps (each tested before the next)

| # | Step | Done when |
|---|---|---|
| 0 | Inventory and plan | this document |
| 1 | D1 schema from the live schema; D1 databases (test and live) | every table created, types and keys checked |
| 2 | The drop-in client + unit tests | the checker agrees with Supabase on real queries |
| 3 | Copy data Supabase → D1 (repeatable script) | row counts and spot checks match |
| 4 | Files → R2 (repeatable copy) | every file reachable at its new address |
| 5 | Sign-in replacement (behind a switch, tested on a preview) | email code, Google, staff, admin, sign-out all work |
| 6 | Agent, video builder, email worker, scripts on the data API | a class, a video and an email work end to end |
| 7 | Full test on a preview with a fresh data copy | applications, payments, lessons, tutors, ads, email |
| 8 | Switch (quiet night): final copy, switch, watch | live site on Cloudflare only |
| 9 | Keep Supabase read-only one week as fallback, then cancel | Supabase removed from code and accounts |

Rules: applications must never be lost (the switch copies the very last rows); every step can be rolled back until step 9.

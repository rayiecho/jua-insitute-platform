-- Jua's own sign-in (replaces Supabase Auth). Applied after schema.sql.
-- The same user ids as Supabase Auth, so every platform_users row and everything linked to it carries over.

-- Everyone who can sign in.
CREATE TABLE IF NOT EXISTS "auth_users" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "last_sign_in_at" TEXT,
  "email_confirmed_at" TEXT,
  "user_metadata" TEXT NOT NULL DEFAULT '{}',
  "app_metadata" TEXT NOT NULL DEFAULT '{}'
);
CREATE UNIQUE INDEX IF NOT EXISTS "auth_users_email" ON "auth_users" (lower("email"));

-- One sign-in code per email at a time (only its keyed hash is kept), with tries and resends counted.
CREATE TABLE IF NOT EXISTS "auth_codes" (
  "email" TEXT PRIMARY KEY,
  "code_hash" TEXT NOT NULL,
  "expires_at" INTEGER NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "sent_count" INTEGER NOT NULL DEFAULT 1,
  "window_start" INTEGER NOT NULL,
  "meta" TEXT NOT NULL DEFAULT '{}'
);

-- Signed-in browsers. The cookie holds a random token; only its SHA-256 is stored here.
CREATE TABLE IF NOT EXISTS "auth_sessions" (
  "id" TEXT PRIMARY KEY,
  "user_id" TEXT NOT NULL REFERENCES "auth_users"("id") ON DELETE CASCADE,
  "created_at" TEXT NOT NULL,
  "expires_at" INTEGER NOT NULL,
  "last_seen_at" INTEGER NOT NULL,
  "user_agent" TEXT
);
CREATE INDEX IF NOT EXISTS "auth_sessions_user" ON "auth_sessions" ("user_id");

-- Google sign-in in progress (state + PKCE verifier), for ten minutes.
CREATE TABLE IF NOT EXISTS "auth_oauth" (
  "state" TEXT PRIMARY KEY,
  "verifier" TEXT NOT NULL,
  "next" TEXT,
  "expires_at" INTEGER NOT NULL
);

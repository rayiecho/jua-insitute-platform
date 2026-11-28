-- Jua Institute — database security rules (2026-11-28).
--
-- How data is reached: ONLY through trusted server code (the web app's API
-- routes and pages, the tutor agent, the video worker), which all use the
-- service-role key. The public "anon" key that ships inside the website is
-- used for sign-in only (Supabase Auth, a separate schema) and never reads
-- or writes app tables. Verified 2026-11-28: no client code calls
-- .from()/.rpc()/.channel() with the browser client.
--
-- So the rule is simple and strict: the public roles (anon, authenticated)
-- get NO access to any app table or function. Row-level security is on for
-- every table as a second lock. The service role is unaffected (it bypasses
-- RLS by design), so the app keeps working exactly as before.
--
-- Safe to run more than once.

-- 1. Row-level security on for every table in the public schema, including
--    any created without it (classroom_participants, conversation_summaries
--    and lesson_memory_vectors could not be confirmed from outside).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- 2. Take away the public roles' table, sequence and function rights.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;

-- Make sure the server's own role keeps full access (normally already true).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- 3. And for anything created later, so a new table is never open by accident.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

-- 4. Check: every row below should say rls_on = true.
select tablename, rowsecurity as rls_on
from pg_tables
where schemaname = 'public'
order by rowsecurity, tablename;

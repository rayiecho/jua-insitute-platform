-- 0036: learners can be moved to the recycle bin as a whole (decided 2026-12-13: the learning app is for
-- admitted learners only; earlier sign-ups wait in the bin while the super admin decides, one by one,
-- to email them the next step, restore them, or delete them for good).
-- Archiving keeps every row: the learner is only marked, hidden from staff lists, and (not being
-- admitted) has no access. Deleting for good removes the account and, through the existing
-- "on delete cascade" links, all of its data.

alter table platform_users add column if not exists archived_at timestamptz;
alter table platform_users add column if not exists archived_by text;

-- A bin item is either rows saved before deleting them ('rows'), or a whole archived learner ('learner', ref_id = their id).
alter table recycle_bin add column if not exists kind text not null default 'rows';
alter table recycle_bin add column if not exists ref_id text;
create index if not exists recycle_bin_ref on recycle_bin(kind, ref_id);

notify pgrst, 'reload schema';

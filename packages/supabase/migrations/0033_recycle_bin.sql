-- 0033: recycle bin. Whatever staff delete in the staff area is kept here first, so it can be
-- restored. Staff see and restore what they deleted; only the super admin deletes for good.

create table if not exists recycle_bin (
  id uuid primary key default gen_random_uuid(),
  area text not null,                 -- for example 'Content', 'Finance', 'Facilitator'
  label text not null,                -- what it was, in words: 'Quiz question: What is a browser?'
  items jsonb not null,               -- [{ "table": "...", "rows": [ ... ] }], restored in this order
  r2_keys text[] not null default '{}', -- media files kept in storage until deleted for good
  deleted_by text not null,           -- staff email
  deleted_at timestamptz not null default now(),
  restored_at timestamptz,
  restored_by text
);
create index if not exists recycle_bin_recent on recycle_bin(deleted_at desc);
create index if not exists recycle_bin_by on recycle_bin(deleted_by, deleted_at desc);

alter table recycle_bin enable row level security;
revoke all on recycle_bin from anon, authenticated;
grant all on recycle_bin to service_role;
notify pgrst, 'reload schema';

-- 0038: the typing course (every learner, required): each passed stage and the final typing test.
-- Run once in the Supabase SQL editor. Safe to run again.
create table if not exists typing_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  stage int not null,               -- 1-10 the stages, 11 the final 1-minute typing test
  wpm int not null,
  accuracy int not null,
  passed boolean not null default false,
  device text,                      -- 'keyboard' or 'phone'
  created_at timestamptz not null default now()
);
create index if not exists typing_results_user on typing_results(user_id, stage);

alter table typing_results enable row level security;
revoke all on typing_results from anon, authenticated;
grant all on typing_results to service_role;

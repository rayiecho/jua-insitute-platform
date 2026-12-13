-- 0035: assignments inside lessons (Content studio -> Add block -> Assignment).
-- A learner hands in work by writing it in the lesson (saved as they type), uploading a file, or
-- sharing a link, as the assignment allows. A facilitator (or Learning & support) marks it:
-- reviewed (with feedback and an optional score) or returned for another try.

create table if not exists lesson_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  node_id uuid not null references curriculum_nodes(id) on delete cascade,
  block_id text not null,      -- the assignment block's own id, so reordering blocks never mixes work up
  text text,
  link text,
  file_key text,                 -- in the media storage, under submissions/ (served only through the site, with a sign-in check)
  file_name text,
  file_size bigint,
  file_type text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'reviewed', 'returned')),
  submitted_at timestamptz,
  score int,
  feedback text,
  reviewed_by text,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, node_id, block_id)
);
create index if not exists lesson_submissions_marking on lesson_submissions(status, submitted_at);

alter table lesson_submissions enable row level security;
revoke all on lesson_submissions from anon, authenticated;
grant all on lesson_submissions to service_role;
notify pgrst, 'reload schema';

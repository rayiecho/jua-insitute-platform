-- Code studio: learners' own coding projects (HTML, CSS, JavaScript files), saved to their
-- account so they can open them on any computer, including shared hub computers.
-- Written only through the server (service key) after checking the signed-in learner.

create table if not exists code_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  files jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists code_projects_user_idx on code_projects (user_id, updated_at desc);

alter table code_projects enable row level security;

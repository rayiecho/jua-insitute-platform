-- Jua Institute: the learning app (elearn.juainstitute.tech). Safe to run more than once.
--   1. The content studio: a media library (files in Cloudflare R2, served from media.juainstitute.tech),
--      a version history of every lesson saved in the studio, and lessons the studio owns.
--   2. Essays written in lessons, with AI feedback and a facilitator's review.
--   3. Mission building (weeks 9-12), mentor and coach requests, and the learner's portfolio.

-- ------------------------------------------------------------------ 1. content studio
create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                    -- the file's name in the R2 bucket
  url text not null,                           -- https://media.juainstitute.tech/<key>
  title text not null,
  kind text not null check (kind in ('video', 'pdf', 'image', 'audio', 'document', 'other')),
  mime text,
  size_bytes bigint,
  tags text[] not null default '{}',
  course_id uuid references courses(id) on delete set null,   -- shown in this programme's resources
  in_library boolean not null default true,    -- listed in the learners' Resources tab
  uploaded_by text,
  created_at timestamptz not null default now()
);
create index if not exists media_assets_course on media_assets(course_id, created_at desc);

-- Lessons edited in the studio: the file loader (scripts/load-content.mjs) leaves these alone.
alter table curriculum_nodes add column if not exists studio_edited_at timestamptz;

create table if not exists curriculum_node_versions (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references curriculum_nodes(id) on delete cascade,
  title text,
  goal text,
  blocks jsonb,
  content_status text,
  saved_by text,
  saved_at timestamptz not null default now()
);
create index if not exists curriculum_node_versions_node on curriculum_node_versions(node_id, saved_at desc);

-- ------------------------------------------------------------------ 2. essays
create table if not exists lesson_essays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  node_id uuid not null references curriculum_nodes(id) on delete cascade,
  block_index integer not null,
  text text not null,
  words integer not null default 0,
  ai_feedback jsonb,                           -- { strengths, improve, score }
  status text not null default 'submitted' check (status in ('submitted', 'reviewed', 'returned')),
  facilitator_feedback text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, node_id, block_index)
);
create index if not exists lesson_essays_status on lesson_essays(status, created_at);

-- ------------------------------------------------------------------ 3. mission, mentors, portfolio
create table if not exists mission_workspaces (
  user_id uuid primary key references platform_users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,     -- problem tree, idea canvas, plan and budget, prototype steps
  updated_at timestamptz not null default now()
);

create table if not exists mentor_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  kind text not null default 'mentor' check (kind in ('mentor', 'coach')),
  topic text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'matched', 'closed')),
  matched_with text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentor_requests_status on mentor_requests(status, created_at);

create table if not exists portfolios (
  user_id uuid primary key references platform_users(id) on delete cascade,
  slug text unique,                            -- juainstitute.tech/p/<slug> when published
  published boolean not null default false,
  headline text,
  about text,
  links jsonb not null default '[]'::jsonb,    -- [{ label, url }]
  items jsonb not null default '[]'::jsonb,    -- [{ title, text, url, image }]
  updated_at timestamptz not null default now()
);

alter table media_assets enable row level security;
alter table curriculum_node_versions enable row level security;
alter table lesson_essays enable row level security;
alter table mission_workspaces enable row level security;
alter table mentor_requests enable row level security;
alter table portfolios enable row level security;
revoke all on media_assets, curriculum_node_versions, lesson_essays, mission_workspaces, mentor_requests, portfolios from anon, authenticated;
grant all on media_assets, curriculum_node_versions, lesson_essays, mission_workspaces, mentor_requests, portfolios to service_role;
notify pgrst, 'reload schema';

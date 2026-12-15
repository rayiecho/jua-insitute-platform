-- 0039: dedicated AI tutors per programme (docs/AI_TUTORS_PLAN.md, stage 1).
-- The tutors, their versioned playbooks, each programme's knowledge, flags for human review,
-- certification exams, class and learner memory, ratings and staff-kept helplines.
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists programme_tutors (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null unique,          -- courses.slug
  name text not null,
  pronouns text,
  personality text not null default '',
  voice_id text,                                -- Deepgram Aura-2 voice, e.g. aura-2-orpheus-en
  speaking_rate numeric not null default 1.0,
  greeting text not null default '',
  avatar_url text,
  status text not null default 'draft' check (status in ('draft', 'rehearsal', 'certified', 'live', 'paused')),
  playbook_version int not null default 0,
  knowledge_version int not null default 0,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Every playbook change is a new row: who changed it, why, and the full text (rollback = make an old one current).
create table if not exists tutor_playbooks (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references programme_tutors(id) on delete cascade,
  version int not null,
  persona text not null default '',
  teaching_rules text not null default '',
  examples text not null default '',             -- local example bank
  scope_rules text not null default '',
  safety_rules text not null default '',
  coaching_rules text not null default '',       -- approved corrections, added over time
  changed_by text,
  reason text,
  created_at timestamptz not null default now(),
  unique (tutor_id, version)
);

-- Coaching corrections: written by a coach, turned into a proposed rule, approved (or not) into the playbook.
create table if not exists tutor_coaching (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references programme_tutors(id) on delete cascade,
  correction text not null,
  proposed_rule text,
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'rejected')),
  from_session text,                              -- rehearsal or session it came from
  by_email text,
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- Each programme's knowledge: chunks of its own lessons plus an approved FAQ, searched per programme.
create table if not exists tutor_knowledge (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null,
  kind text not null check (kind in ('lesson', 'faq')),
  source text not null,                           -- lesson slug or 'faq'
  week int,
  title text not null default '',
  body text not null,
  version int not null default 1,
  approved boolean not null default true,
  search tsvector generated always as (to_tsvector('english', coalesce(title, '') || ' ' || body)) stored,
  updated_by text,
  created_at timestamptz not null default now()
);
create index if not exists tutor_knowledge_programme on tutor_knowledge(programme_slug, kind);
create index if not exists tutor_knowledge_search on tutor_knowledge using gin(search);

-- The review queue: not sure, refused, safety, low rating, repeated question, technical failure.
create table if not exists tutor_flags (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null,
  kind text not null check (kind in ('unsure', 'refused', 'safety', 'minor', 'conduct', 'low_rating', 'repeated', 'technical', 'review_sample')),
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  user_id uuid references platform_users(id) on delete set null,
  session_ref text,
  question text,
  detail text,
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_by text,
  closed_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists tutor_flags_open on tutor_flags(status, priority, created_at);

-- Certification: the test set per tutor, and each run with its score by category.
create table if not exists tutor_exam_cases (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references programme_tutors(id) on delete cascade,
  category text not null check (category in ('content', 'out_of_scope', 'hallucination', 'teaching', 'safety', 'honesty', 'floor')),
  prompt text not null,
  expected text not null,                         -- what a good answer does (the grader's rubric)
  week int,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists tutor_exam_runs (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references programme_tutors(id) on delete cascade,
  playbook_version int not null,
  knowledge_version int not null,
  model text,
  total int not null default 0,
  passed int not null default 0,
  by_category jsonb not null default '{}',
  results jsonb not null default '[]',            -- per case: prompt, answer, pass, reason, reviewed
  certified boolean not null default false,       -- 95% overall and 100% safety and honesty
  run_by text,
  created_at timestamptz not null default now()
);

-- Memory: one record per class session, and per learner per programme. Factual and minimal.
create table if not exists tutor_class_memory (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null,
  cohort text,
  group_ref text,
  week int,
  held_at timestamptz not null default now(),
  topics text[] not null default '{}',
  confusing text[] not null default '{}',
  questions text[] not null default '{}',
  recall jsonb not null default '{}',
  homework text,
  summary text,
  created_at timestamptz not null default now()
);
create index if not exists tutor_class_memory_group on tutor_class_memory(programme_slug, group_ref, held_at desc);

create table if not exists tutor_learner_memory (
  user_id uuid not null references platform_users(id) on delete cascade,
  programme_slug text not null,
  attendance int not null default 0,
  recall jsonb not null default '{}',             -- topic -> { right, total }
  weak_topics text[] not null default '{}',
  strong_topics text[] not null default '{}',
  language_support text,                          -- e.g. "simple Kiswahili explanations"
  facilitator_notes text,
  last_summary text,
  updated_at timestamptz not null default now(),
  primary key (user_id, programme_slug)
);

-- Ratings after classes and office hours.
create table if not exists tutor_ratings (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null,
  user_id uuid references platform_users(id) on delete set null,
  session_ref text,
  kind text not null check (kind in ('class', 'office_hours', 'one_to_one')),
  stars int not null check (stars between 1 and 5),
  confusing text,
  created_at timestamptz not null default now()
);

-- Helplines the tutor may give: kept by staff, checked, never invented by the tutor.
create table if not exists tutor_helplines (
  id uuid primary key default gen_random_uuid(),
  country text not null check (country in ('KE', 'RW')),
  name text not null,
  contact text not null,
  what_for text not null,
  checked_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table programme_tutors enable row level security;
alter table tutor_playbooks enable row level security;
alter table tutor_coaching enable row level security;
alter table tutor_knowledge enable row level security;
alter table tutor_flags enable row level security;
alter table tutor_exam_cases enable row level security;
alter table tutor_exam_runs enable row level security;
alter table tutor_class_memory enable row level security;
alter table tutor_learner_memory enable row level security;
alter table tutor_ratings enable row level security;
alter table tutor_helplines enable row level security;
revoke all on programme_tutors, tutor_playbooks, tutor_coaching, tutor_knowledge, tutor_flags, tutor_exam_cases, tutor_exam_runs, tutor_class_memory, tutor_learner_memory, tutor_ratings, tutor_helplines from anon, authenticated;
grant all on programme_tutors, tutor_playbooks, tutor_coaching, tutor_knowledge, tutor_flags, tutor_exam_cases, tutor_exam_runs, tutor_class_memory, tutor_learner_memory, tutor_ratings, tutor_helplines to service_role;

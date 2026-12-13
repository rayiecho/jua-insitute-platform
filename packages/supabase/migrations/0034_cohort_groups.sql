-- 0034: class groups and the weekly timetable (Admin -> Timetable & groups).
-- Learners in the same programme are grouped (20 at most). Each group has two 45-minute classes a
-- week in weeks 1-8: one with its facilitator, one with the AI tutor. Times are Kenya time; the
-- timetable gives no learner and no facilitator two classes at once.

create table if not exists cohort_groups (
  id uuid primary key default gen_random_uuid(),
  cohort text not null,
  course_id uuid not null references courses(id) on delete cascade,
  letter text not null,                                   -- A, B, C ... within the programme
  facilitator_id uuid references facilitators(id) on delete set null,
  human_day int check (human_day between 0 and 6),        -- class with the facilitator: weekday (0 Sunday)
  human_min int check (human_min between 0 and 1439),     -- and start, minutes after midnight
  ai_day int check (ai_day between 0 and 6),              -- class with the AI tutor
  ai_min int check (ai_min between 0 and 1439),
  meet_link text,                                         -- the facilitator's class link (Google Meet), set by them
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (cohort, course_id, letter)
);

create table if not exists cohort_group_members (
  group_id uuid not null references cohort_groups(id) on delete cascade,
  user_id uuid not null references platform_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists cohort_group_members_user on cohort_group_members(user_id);

-- The AI tutor classes are ordinary live classes, one per group per week.
alter table class_sessions add column if not exists group_id uuid references cohort_groups(id) on delete cascade;

alter table cohort_groups enable row level security;
alter table cohort_group_members enable row level security;
revoke all on cohort_groups, cohort_group_members from anon, authenticated;
grant all on cohort_groups, cohort_group_members to service_role;
notify pgrst, 'reload schema';

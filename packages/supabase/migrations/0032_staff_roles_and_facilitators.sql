-- 0032: staff roles (the owner stays super admin in code) and facilitator dashboards.
--
-- staff_members: each staff email and the roles it holds. Roles:
--   admissions     Admissions & aid: programme and course applications, scholarships, waitlist, team applications
--   learning       Learning & support: learners, enrolments, live learning, facilitators, submissions, mentors, complaints
--   content        Content: content studio, courses, lessons, quizzes, videos, voice
--   finance        Finance: finance, payments, headquarters fund
--   communications Communications: inbox, send to learners, website messages, public site, visitors
--   reviewer       Scholarship reviewer: reviews scholarship applications at /review
-- Only the super admin adds, changes or removes staff (Admin -> Staff & roles).

create table if not exists staff_members (
  email text primary key check (email = lower(email)),
  name text,
  roles text[] not null default '{}',
  active boolean not null default true,
  added_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Which programmes each facilitator teaches: they see only those learners (plus anyone who booked them).
create table if not exists facilitator_courses (
  facilitator_id uuid not null references facilitators(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (facilitator_id, course_id)
);
create index if not exists facilitator_courses_course on facilitator_courses(course_id);

-- Updates a facilitator sends to the learners of one programme (shown in their notifications).
create table if not exists facilitator_messages (
  id uuid primary key default gen_random_uuid(),
  facilitator_id uuid not null references facilitators(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  body text not null,
  sent_to integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists facilitator_messages_recent on facilitator_messages(facilitator_id, created_at desc);

alter table staff_members enable row level security;
alter table facilitator_courses enable row level security;
alter table facilitator_messages enable row level security;
revoke all on staff_members, facilitator_courses, facilitator_messages from anon, authenticated;
grant all on staff_members, facilitator_courses, facilitator_messages to service_role;
notify pgrst, 'reload schema';

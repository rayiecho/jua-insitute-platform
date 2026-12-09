-- Jua Institute: the weekly learning loop. Safe to run more than once.
--
-- Each week a learner has:
--   - 20 minutes with the AI tutor, started at any time, no booking (tutor_week_use counts it);
--   - a 45-minute class with a facilitator on Google Meet, written up as class notes (class_notes);
--   - up to two 15-minute office hours with a facilitator (bookings, unchanged).
-- The notes of each one are shared with the others, so the AI tutor, the facilitators and the
-- learner all know what was taught last time. No audio is stored anywhere: only the words, as text.
-- Notes are kept for the course and 6 months after (the daily job in /api/cron/access deletes
-- class notes and AI tutor notes older than 240 days).

-- Seconds of AI tutor time each learner used, per Kenya week (weeks start on Monday).
create table if not exists tutor_week_use (
  user_id uuid not null references platform_users(id) on delete cascade,
  week_start date not null,
  seconds integer not null default 0,
  primary key (user_id, week_start)
);

create or replace function add_tutor_seconds(p_user uuid, p_week date, p_seconds integer)
returns integer language sql as $$
  insert into tutor_week_use (user_id, week_start, seconds) values (p_user, p_week, greatest(p_seconds, 0))
  on conflict (user_id, week_start) do update set seconds = tutor_week_use.seconds + greatest(p_seconds, 0)
  returning seconds;
$$;

-- What happened in each AI tutor session, written by AI at the end of it. Read by the learner, the
-- learner's facilitators, and the AI tutor itself next time.
create table if not exists tutor_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid references courses(id) on delete set null,
  room text,
  seconds integer not null default 0,
  report jsonb not null,           -- same shape as meet_reports.report
  created_at timestamptz not null default now()
);
create index if not exists tutor_notes_user on tutor_notes(user_id, created_at desc);

-- A facilitator's class on Google Meet, turned into notes for everyone in the course.
create table if not exists class_notes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  facilitator_id uuid references facilitators(id) on delete set null,
  title text not null,
  held_at timestamptz not null default now(),
  source text not null default 'recording' check (source in ('recording', 'pasted')),
  status text not null default 'recording' check (status in ('recording', 'making', 'ready', 'failed')),
  report jsonb,
  line_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists class_notes_course on class_notes(course_id, held_at desc);

create table if not exists class_note_lines (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references class_notes(id) on delete cascade,
  speaker text not null,
  said_at timestamptz not null,
  text text not null
);
create index if not exists class_note_lines_note on class_note_lines(note_id, said_at);

alter table tutor_week_use enable row level security;
alter table tutor_notes enable row level security;
alter table class_notes enable row level security;
alter table class_note_lines enable row level security;
revoke all on tutor_week_use, tutor_notes, class_notes, class_note_lines from anon, authenticated;
grant all on tutor_week_use, tutor_notes, class_notes, class_note_lines to service_role;
revoke all on function add_tutor_seconds(uuid, date, integer) from anon, authenticated, public;
grant execute on function add_tutor_seconds(uuid, date, integer) to service_role;
notify pgrst, 'reload schema';

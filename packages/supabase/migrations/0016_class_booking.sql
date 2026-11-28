-- Jua Institute — learners book live classes themselves.
-- The admin publishes class times with a number of seats and a booking mode:
--   'request'  learners ask for a seat; the admin approves or declines
--   'instant'  learners take a free seat straight away
--   'assigned' only learners the admin adds (the old behaviour)
-- Each learner's place in a class has a status. Existing places were all
-- added by the admin, so they become 'approved'. Safe to run more than once.

alter table class_sessions
  add column if not exists capacity integer not null default 6,
  add column if not exists booking_mode text not null default 'request';

do $$ begin
  alter table class_sessions add constraint class_sessions_booking_mode_check
    check (booking_mode in ('request', 'instant', 'assigned'));
exception when duplicate_object then null; end $$;

alter table class_session_enrollments
  add column if not exists status text not null default 'approved',
  add column if not exists requested_at timestamp with time zone,
  add column if not exists decided_at timestamp with time zone;

do $$ begin
  alter table class_session_enrollments add constraint class_session_enrollments_status_check
    check (status in ('requested', 'approved', 'declined', 'cancelled'));
exception when duplicate_object then null; end $$;

create index if not exists idx_class_session_enrollments_status on class_session_enrollments(class_session_id, status);

-- Same rule as every table (migration 0015): RLS on, server-only access.
alter table class_sessions enable row level security;
alter table class_session_enrollments enable row level security;

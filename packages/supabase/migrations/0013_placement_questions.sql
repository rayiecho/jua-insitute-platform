-- Jua Institute — placement/diagnostic assessment. A real, graded quiz that
-- determines which week a new learner starts at, instead of always Week 1.
-- Feeds into the existing application -> OTP -> provision pipeline (see
-- lib/auth/provision.ts) rather than creating a parallel enrollment path.

create table placement_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade not null,
  topic text not null,
  question text not null,
  options jsonb not null,
  correct_index integer not null,
  sequence_order integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index idx_placement_questions_course on placement_questions(course_id);

alter table enrollment_applications
  add column recommended_week_id uuid references course_weeks(id),
  add column topic_scores jsonb;

-- 0040: weekly lesson plans for the programme AI tutors (the same class for every group), and class
-- transcripts (text only, kept 6 months, then deleted by the daily job). docs/AI_TUTORS_PLAN.md, stage 2.
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists tutor_lesson_plans (
  id uuid primary key default gen_random_uuid(),
  programme_slug text not null,
  week int not null,
  plan text not null,                              -- the 7-step class, written for this week's 3 lessons
  status text not null default 'draft' check (status in ('draft', 'approved')),
  generated_by text,
  approved_by text,
  approved_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (programme_slug, week)
);

alter table tutor_class_memory add column if not exists transcript text;
alter table tutor_class_memory add column if not exists attendees text[] not null default '{}';
alter table tutor_class_memory add column if not exists class_session_id uuid;

alter table tutor_lesson_plans enable row level security;
revoke all on tutor_lesson_plans from anon, authenticated;
grant all on tutor_lesson_plans to service_role;

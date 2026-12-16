-- 0042: AI group office hours. A live class can now be an "office hour": 30 minutes, up to 10
-- learners, run by the programme's AI tutor as open questions and answers (not the 7-step class),
-- with the same raise-your-hand floor control. The daily job schedules them for each programme
-- whose tutor is certified. docs/AI_TUTORS_PLAN.md, stage 3.
-- Run once in the Supabase SQL editor. Safe to run again.

alter table class_sessions add column if not exists session_kind text not null default 'class';

do $$ begin
  alter table class_sessions add constraint class_sessions_kind_check check (session_kind in ('class', 'office_hours'));
exception when duplicate_object then null; end $$;

create index if not exists class_sessions_kind on class_sessions(course_id, session_kind, scheduled_start);
notify pgrst, 'reload schema';

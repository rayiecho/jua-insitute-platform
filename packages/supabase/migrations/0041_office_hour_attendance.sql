-- 0041: office hours with facilitators: attendance (who came) and the facilitator's short notes after
-- the session. The notes also go into the learner's AI tutor memory, so the tutor knows what was
-- covered. Volunteer hours are counted from sessions where both came. docs/AI_TUTORS_PLAN.md, stage 3.
-- Run once in the Supabase SQL editor. Safe to run again.

alter table bookings add column if not exists attendance text check (attendance in ('both', 'learner_absent', 'facilitator_absent'));
alter table bookings add column if not exists facilitator_notes text;
alter table bookings add column if not exists closed_at timestamptz;

create index if not exists bookings_facilitator_attendance on bookings(facilitator_id, attendance) where facilitator_id is not null;

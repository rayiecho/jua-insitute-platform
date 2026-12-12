-- Jua Institute: applications to the Jua Programme (3-month cohorts). Safe to run more than once.
--
-- Filled in on the public page /programme before the applicant has an account. One application per
-- person per cohort (by email); a repeated try is counted on the first application (repeat_attempts)
-- so staff can see it. Staff review them in Admin → Programme applications.

create table if not exists programme_applications (
  id uuid primary key default gen_random_uuid(),
  cohort text not null,                       -- for example 'cohort-1'
  name text not null,
  email text not null,
  phone text,
  age integer,
  location text,
  situation text,                             -- in school, working, looking for work, ...
  quick jsonb not null default '{}'::jsonb,   -- the 4 quick questions, as answered
  suggested text not null check (suggested in ('full', 'p80', 'p50', 'self')),
  requested text not null check (requested in ('full', 'p80', 'p50', 'self')),
  pay_plan text check (pay_plan in ('full', 'two')),
  mission text not null,
  commitment text not null,
  voice_path text,                            -- optional voice note, bucket scholarship-voice
  status text not null default 'received' check (status in ('received', 'reviewing', 'shortlisted', 'awarded', 'admitted', 'waitlisted', 'declined', 'disqualified', 'withdrawn')),
  award text check (award in ('full', 'p80', 'p50', 'self')),
  repeat_attempts integer not null default 0,
  note text,                                  -- staff only
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists programme_applications_one_each on programme_applications(cohort, lower(email));
create index if not exists programme_applications_cohort on programme_applications(cohort, created_at desc);

alter table programme_applications enable row level security;
revoke all on programme_applications from anon, authenticated;
grant all on programme_applications to service_role;
notify pgrst, 'reload schema';

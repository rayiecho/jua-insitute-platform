-- Jua Institute: the full Jua Programme application, admission, offers and programme payments.
-- Builds on 0029_programme_applications.sql. Safe to run more than once.

-- The full application (A2 of the round-2 brief).
alter table programme_applications
  add column if not exists dob date,
  add column if not exists country text,
  add column if not exists district text,
  add column if not exists attend text,                       -- 'hub' (Ogwedhi, in person) or 'online'
  add column if not exists education text,
  add column if not exists computer_skills text,              -- never / basic / comfortable / advanced
  add column if not exists programmes text[] not null default '{}',   -- course slugs, at most 2
  add column if not exists hours text,                        -- under5 / 5-10 / 10-15 / over15
  add column if not exists weekly_ok boolean,
  add column if not exists essay text,
  add column if not exists voice_seconds integer,
  add column if not exists pledge_name text,
  add column if not exists agreements jsonb not null default '{}'::jsonb,
  add column if not exists heard text,
  add column if not exists referral text,
  add column if not exists points integer,
  add column if not exists flags text[] not null default '{}',
  add column if not exists admission text,                    -- admitted / conditional / not_admitted
  add column if not exists conditions text[] not null default '{}',   -- guardian / hours
  add column if not exists conditions_met_at timestamptz,
  add column if not exists guardian_path text,
  add column if not exists verify_call boolean not null default false,
  add column if not exists token uuid not null default gen_random_uuid(),
  add column if not exists offer_expires_at timestamptz,
  add column if not exists accepted_at timestamptz,
  add column if not exists user_id uuid references platform_users(id) on delete set null,
  add column if not exists reminders text[] not null default '{}',
  -- The application is saved after each step (status 'draft') and resumed with the verified email.
  add column if not exists village text,
  add column if not exists occupation text,
  add column if not exists email_verified_at timestamptz,
  add column if not exists group_joined_at timestamptz,
  add column if not exists funding text,                      -- 'self' or 'aid'
  add column if not exists draft_step integer not null default 1,
  add column if not exists submitted_at timestamptz;

alter table programme_applications alter column mission drop not null;
alter table programme_applications alter column commitment drop not null;
alter table programme_applications alter column suggested drop not null;
alter table programme_applications alter column requested drop not null;
alter table programme_applications alter column status set default 'draft';
create unique index if not exists programme_applications_token on programme_applications(token);

-- Suggested options: 'full80' (Full or 80%), 'p80', 'p50', 'self'.
alter table programme_applications drop constraint if exists programme_applications_suggested_check;
alter table programme_applications drop constraint if exists programme_applications_requested_check;
alter table programme_applications add constraint programme_applications_suggested_check check (suggested in ('full80', 'full', 'p80', 'p50', 'self'));
alter table programme_applications add constraint programme_applications_requested_check check (requested in ('full80', 'full', 'p80', 'p50', 'self'));

-- received → (reviewing / shortlisted) → offered → admitted, or waitlisted / declined / disqualified.
-- Self-sponsored: awaiting_payment → admitted after the first payment.
alter table programme_applications drop constraint if exists programme_applications_status_check;
alter table programme_applications add constraint programme_applications_status_check check (status in (
  'draft', 'received', 'reviewing', 'shortlisted', 'conditional', 'not_admitted', 'awaiting_payment', 'offered',
  'admitted', 'waitlisted', 'declined', 'disqualified', 'withdrawn', 'expired'));

-- 6-digit codes that verify an applicant's email (kept 15 minutes; only a hash is stored).
create table if not exists programme_email_codes (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_count integer not null default 1,
  created_at timestamptz not null default now()
);
alter table programme_email_codes enable row level security;
revoke all on programme_email_codes from anon, authenticated;
grant all on programme_email_codes to service_role;

-- Payments for the programme, recorded against the application (and so the cohort).
create table if not exists programme_payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references programme_applications(id) on delete cascade,
  cohort text not null,
  amount numeric(12, 2) not null,
  currency text not null check (currency in ('KES', 'USD', 'RWF')),
  amount_usd numeric(10, 2) not null,
  method text not null check (method in ('mpesa', 'momo', 'card')),
  reference text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  note text,
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists programme_payments_reference on programme_payments(method, upper(reference)) where status <> 'rejected';
create index if not exists programme_payments_app on programme_payments(application_id, created_at);

alter table programme_payments enable row level security;
revoke all on programme_payments from anon, authenticated;
grant all on programme_payments to service_role;
notify pgrst, 'reload schema';

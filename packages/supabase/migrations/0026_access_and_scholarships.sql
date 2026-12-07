-- Jua access model, Jua Foundation Scholarships, practice, manual payments, fund and referrals.
-- See docs/access-and-scholarships-plan.md. Safe to run more than once.
-- Every table is written only by the server (service key) after checking who is signed in;
-- row level security is on with no policies, so the public key can read nothing.

-- Learners registered at a physical Jua hub (free during the pilot when the setting is on).
alter table platform_users add column if not exists hub_learner boolean not null default false;

-- How a learner covers a course: price fixed when they first choose, and how many parts.
alter table course_funding add column if not exists price_usd numeric(10, 2);
alter table course_funding add column if not exists founding boolean not null default false;
alter table course_funding add column if not exists instalments int not null default 1 check (instalments between 1 and 3);

-- Staff roles beyond the owner: reviewers review and award; admins do everything.
create table if not exists staff_roles (
  email text primary key,
  role text not null check (role in ('reviewer', 'admin')),
  created_at timestamptz not null default now()
);

-- Scholarship rounds and their caps.
create table if not exists scholarship_rounds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  cap_full int not null default 0 check (cap_full >= 0),
  cap_partial int not null default 0 check (cap_partial >= 0),
  created_at timestamptz not null default now()
);
insert into scholarship_rounds (name, opens_at, closes_at, cap_full, cap_partial)
values ('January 2027 Founding Round', '2026-12-07T00:00:00+03:00', '2027-03-31T23:59:59+03:00', 30, 100)
on conflict (name) do nothing;

create table if not exists scholarship_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  round_id uuid references scholarship_rounds(id) on delete set null,
  tier_requested text check (tier_requested in ('full', 'p80', 'p50')),
  answers jsonb not null default '{}'::jsonb,
  voice_path text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'under_review', 'awarded', 'accepted', 'declined', 'expired', 'withdrawn', 'paused', 'waitlisted')),
  tier_awarded text check (tier_awarded in ('full', 'p80', 'p50')),
  score jsonb,
  reviewer_note text,
  decided_by text,
  decided_at timestamptz,
  offer_expires_at timestamptz,
  accepted_at timestamptz,
  paused_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists scholarship_applications_user_idx on scholarship_applications (user_id, course_id);
create index if not exists scholarship_applications_status_idx on scholarship_applications (status, submitted_at desc);
-- One live application per learner per course (drafts and finished ones don't count twice).
create unique index if not exists scholarship_applications_one_open
  on scholarship_applications (user_id, course_id)
  where status in ('draft', 'submitted', 'under_review', 'awarded', 'accepted', 'paused');

-- Payments a learner made to Jua's M-Pesa or MoMo number, waiting for staff to confirm the code.
create table if not exists manual_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  method text not null check (method in ('mpesa', 'momo')),
  code text not null,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null check (currency in ('KES', 'RWF', 'USD')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  payment_id uuid references payments(id) on delete set null,
  note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists manual_payments_code_idx on manual_payments (method, upper(code)) where status <> 'rejected';
create index if not exists manual_payments_status_idx on manual_payments (status, created_at desc);

-- The Jua Foundation Scholarship Fund: 20% of every full-price payment.
create table if not exists fund_ledger (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references payments(id) on delete cascade,
  amount_usd numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

-- Referrals and marketers' commission.
create table if not exists marketers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists referral_codes (
  code text primary key,
  user_id uuid unique references platform_users(id) on delete cascade,
  marketer_id uuid unique references marketers(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (marketer_id is null))
);
create table if not exists referrals (
  user_id uuid primary key references platform_users(id) on delete cascade,
  code text not null references referral_codes(code) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists commissions (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references payments(id) on delete cascade,
  marketer_id uuid not null references marketers(id) on delete cascade,
  amount_usd numeric(10, 2) not null,
  month text not null,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

-- Practice: spaced repetition boxes per item, and minutes per day (streaks, engagement).
create table if not exists practice_cards (
  user_id uuid not null references platform_users(id) on delete cascade,
  item_key text not null,
  course_id uuid not null references courses(id) on delete cascade,
  box int not null default 0,
  due_on date not null default current_date,
  seen int not null default 0,
  right_count int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_key)
);
create table if not exists practice_days (
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  day date not null,
  items int not null default 0,
  correct int not null default 0,
  seconds int not null default 0,
  tutor_turns int not null default 0,
  primary key (user_id, course_id, day)
);

alter table staff_roles enable row level security;
alter table scholarship_rounds enable row level security;
alter table scholarship_applications enable row level security;
alter table manual_payments enable row level security;
alter table fund_ledger enable row level security;
alter table marketers enable row level security;
alter table referral_codes enable row level security;
alter table referrals enable row level security;
alter table commissions enable row level security;
alter table practice_cards enable row level security;
alter table practice_days enable row level security;

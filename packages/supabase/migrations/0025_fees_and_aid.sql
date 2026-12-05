-- Fees and financial aid.
--   course_funding:   how a learner covers a course (pay myself, or financial aid).
--   aid_applications: scholarship and data-support applications, and staff decisions.
--   checkouts:        Paystack payments started from Jua (tuition and headquarters gifts);
--                     a paid tuition checkout also becomes a row in payments (with a receipt).
-- Written only through the server (service key) after checking who is signed in.

create table if not exists course_funding (
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  plan text not null check (plan in ('self', 'aid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

create table if not exists aid_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  kind text not null check (kind in ('partial', 'full', 'data')),
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'submitted' check (status in ('submitted', 'awarded', 'declined', 'withdrawn')),
  award jsonb,
  note text,
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aid_applications_user_idx on aid_applications (user_id, course_id);
create index if not exists aid_applications_status_idx on aid_applications (status, created_at desc);

create table if not exists checkouts (
  reference text primary key,
  purpose text not null check (purpose in ('tuition', 'donation')),
  user_id uuid references platform_users(id) on delete set null,
  course_id uuid references courses(id) on delete set null,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency in ('KES', 'USD')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'abandoned')),
  donor_name text,
  donor_email text,
  payment_id uuid references payments(id) on delete set null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists checkouts_user_idx on checkouts (user_id, status);

alter table course_funding enable row level security;
alter table aid_applications enable row level security;
alter table checkouts enable row level security;

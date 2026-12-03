-- Student portal: team applications, facilitators and bookings, community, complaints, payments,
-- profiles (student number, CV, photo), notifications, stamped documents, withdrawals.
-- Safe to run more than once. Run in the Supabase SQL editor.

create table if not exists staff_applications (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  mode text not null default 'either' check (mode in ('online', 'physical', 'either')),
  name text not null,
  email text not null,
  phone text,
  location text,
  experience text not null,
  motivation text not null,
  availability text,
  link text,
  status text not null default 'new' check (status in ('new', 'reviewing', 'interview', 'accepted', 'declined')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists facilitators (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  role text not null default 'Facilitator',
  bio text,
  subjects text,
  location text,
  meeting_link text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Weekly hours, in minutes after midnight, Kenya time. weekday: 0 Sunday to 6 Saturday.
create table if not exists facilitator_hours (
  id uuid primary key default gen_random_uuid(),
  facilitator_id uuid not null references facilitators(id) on delete cascade,
  weekday integer not null check (weekday between 0 and 6),
  start_min integer not null check (start_min between 0 and 1439),
  end_min integer not null check (end_min between 1 and 1440),
  check (end_min > start_min)
);

create table if not exists facilitator_days_off (
  facilitator_id uuid not null references facilitators(id) on delete cascade,
  day date not null,
  primary key (facilitator_id, day)
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  kind text not null check (kind in ('human', 'ai')),
  facilitator_id uuid references facilitators(id) on delete cascade,
  class_session_id uuid references class_sessions(id) on delete set null,
  course_id uuid references courses(id) on delete set null,
  topic text not null,
  starts_at timestamptz not null,
  duration_minutes integer not null default 30,
  status text not null default 'requested' check (status in ('requested', 'approved', 'declined', 'cancelled')),
  meeting_link text,
  note text,
  created_at timestamptz not null default now()
);
-- One learner per facilitator per time.
create unique index if not exists bookings_one_per_slot on bookings(facilitator_id, starts_at) where status in ('requested', 'approved') and facilitator_id is not null;
create unique index if not exists bookings_one_per_learner_time on bookings(user_id, starts_at) where status in ('requested', 'approved');
create index if not exists bookings_user on bookings(user_id, starts_at);

create table if not exists community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  kind text not null default 'challenge' check (kind in ('challenge', 'question', 'win')),
  title text not null,
  body text not null,
  course_id uuid references courses(id) on delete set null,
  solved boolean not null default false,
  hidden boolean not null default false,
  reports integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists community_posts_recent on community_posts(created_at desc);

create table if not exists community_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references community_posts(id) on delete cascade,
  user_id uuid not null references platform_users(id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists community_replies_post on community_replies(post_id, created_at);

create table if not exists complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  category text not null,
  subject text not null,
  body text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists receipt_numbers start 1;
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint not null unique default nextval('receipt_numbers'),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid references courses(id) on delete set null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'KES' check (currency in ('KES', 'USD', 'RWF')),
  method text not null,
  reference text,
  paid_on date not null default current_date,
  voided boolean not null default false,
  recorded_by text,
  created_at timestamptz not null default now()
);

create sequence if not exists student_numbers start 1;
create table if not exists learner_profiles (
  user_id uuid primary key references platform_users(id) on delete cascade,
  student_no bigint not null unique default nextval('student_numbers'),
  phone text,
  location text,
  bio text,
  photo text,                       -- small JPEG as a data URL
  cv jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user on notifications(user_id, created_at desc);

-- Every stamped document gets a code that anyone can check at /verify/<code>.
create table if not exists issued_documents (
  code text primary key,
  user_id uuid not null references platform_users(id) on delete cascade,
  kind text not null,
  ref text not null,
  title text not null,
  issued_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);

create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Only the server (service role) may read or change these.
do $$
declare t text;
begin
  foreach t in array array['staff_applications','facilitators','facilitator_hours','facilitator_days_off','bookings','community_posts','community_replies','complaints','payments','learner_profiles','notifications','issued_documents','withdrawals'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;
grant usage, select on sequence receipt_numbers, student_numbers to service_role;
notify pgrst, 'reload schema';

-- Written notes of facilitator sessions, and the report made from them. Safe to run more than once.
create table if not exists meet_lines (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  speaker text not null,
  said_at timestamptz not null,
  text text not null
);
create index if not exists meet_lines_session on meet_lines(booking_id, said_at);

create table if not exists meet_reports (
  booking_id uuid primary key references bookings(id) on delete cascade,
  status text not null default 'making' check (status in ('making', 'ready', 'failed')),
  report jsonb,
  line_count integer not null default 0,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table meet_lines enable row level security;
alter table meet_reports enable row level security;
revoke all on meet_lines, meet_reports from anon, authenticated;
grant all on meet_lines, meet_reports to service_role;
notify pgrst, 'reload schema';

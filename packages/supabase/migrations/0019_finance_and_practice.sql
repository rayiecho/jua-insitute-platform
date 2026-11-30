-- Jua Institute: the finance page (money in / money out, profit, break-even) and saved
-- practice results (e.g. typing speed in lesson 3 and lesson 12, for the check-up results).
-- Server code only, like every other table (0015). Safe to run more than once.

-- Money in and money out, recorded by staff. AI and live-class costs are not entered here:
-- the finance page adds them automatically from session_usage_log.
create table if not exists finance_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income', 'expense')),
  category text not null,                       -- e.g. Learner fees, Sponsorship, Hub rent, Internet
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'KES' check (currency in ('KES', 'USD', 'RWF')),
  occurred_on date not null default current_date,
  repeats text not null default 'none' check (repeats in ('none', 'monthly')),  -- monthly: rent, salaries…
  ends_on date,                                  -- last month of a repeating item (empty = still running)
  note text,
  created_by text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
create index if not exists idx_finance_entries_date on finance_entries(occurred_on);

-- Results from practice exercises (typing speed, mouse game, project steps).
create table if not exists practice_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references platform_users(id) on delete cascade not null,
  node_id uuid references curriculum_nodes(id) on delete cascade not null,
  sim text not null,                             -- e.g. typing-trainer, project
  data jsonb not null,                           -- e.g. { wpm, accuracy }
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
create index if not exists idx_practice_results_user on practice_results(user_id, node_id);

alter table finance_entries enable row level security;
alter table practice_results enable row level security;
revoke all on finance_entries from anon, authenticated;
revoke all on practice_results from anon, authenticated;

-- 0037: browser pop-up notifications (Web Push). Each device a learner turns alerts on for is one row.
-- Jua sends a push to these when the learner gets a notification (a new lesson or resource in their
-- programme, a message from their facilitator, a mark, ...). A device that is gone is removed.

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  failures int not null default 0,
  last_ok_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on push_subscriptions(user_id);

alter table push_subscriptions enable row level security;
revoke all on push_subscriptions from anon, authenticated;
grant all on push_subscriptions to service_role;
notify pgrst, 'reload schema';

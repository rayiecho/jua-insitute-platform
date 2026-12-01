-- Jua Institute — two-way email. Replies sent from the admin Inbox (via Amazon SES) are
-- stored next to incoming mail, grouped into conversations (thread_id). Messages to many
-- learners at once are email_broadcasts, sent in small batches, one email per person.

alter table inbox_emails add column if not exists direction text not null default 'in' check (direction in ('in', 'out'));
alter table inbox_emails add column if not exists thread_id uuid;
alter table inbox_emails add column if not exists in_reply_to text;
alter table inbox_emails add column if not exists references_header text;
alter table inbox_emails add column if not exists alt_message_id text;
alter table inbox_emails add column if not exists sent_by text;
update inbox_emails set thread_id = id where thread_id is null;
create index if not exists idx_inbox_emails_thread on inbox_emails(thread_id, created_at);
create index if not exists idx_inbox_emails_alt_id on inbox_emails(alt_message_id);

create table if not exists email_broadcasts (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body text not null,
  audience jsonb not null,
  audience_label text not null,
  total integer not null default 0,
  sent integer not null default 0,
  failed integer not null default 0,
  status text not null default 'sending' check (status in ('sending', 'done')),
  created_by text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  finished_at timestamp with time zone
);

create table if not exists email_broadcast_recipients (
  id uuid primary key default gen_random_uuid(),
  broadcast_id uuid references email_broadcasts(id) on delete cascade not null,
  email text not null,
  first_name text,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  error text,
  sent_at timestamp with time zone,
  unique (broadcast_id, email)
);
create index if not exists idx_broadcast_recipients_pending on email_broadcast_recipients(broadcast_id, status);

alter table email_broadcasts enable row level security;
alter table email_broadcast_recipients enable row level security;
revoke all on email_broadcasts from anon, authenticated;
revoke all on email_broadcast_recipients from anon, authenticated;

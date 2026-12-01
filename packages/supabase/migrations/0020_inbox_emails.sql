-- Jua Institute — emails sent to info@juainstitute.tech. The Cloudflare Email Worker
-- (apps/email-worker) forwards each one to the staff Gmail and saves a copy here,
-- shown on the admin Inbox page. Text only: sender HTML is never rendered.

create table if not exists inbox_emails (
  id uuid primary key default gen_random_uuid(),
  message_id text unique,
  from_address text not null,
  from_name text,
  to_address text not null,
  reply_to text,
  subject text,
  body text,
  attachments jsonb not null default '[]'::jsonb,
  forwarded boolean not null default true,
  size integer,
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_inbox_emails_created on inbox_emails(created_at desc);

alter table inbox_emails enable row level security;
revoke all on inbox_emails from anon, authenticated;

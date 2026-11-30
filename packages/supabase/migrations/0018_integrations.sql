-- Jua Institute: connections to outside services, made by staff from the admin area
-- (first: the YouTube channel lesson videos are posted to). Holds a long-lived login
-- token, so it is reachable by server code only, never by the website's public key.
--
-- Safe to run more than once.

create table if not exists app_integrations (
  key text primary key,                 -- e.g. 'youtube'
  value jsonb not null,                 -- { refresh_token, channel_id, channel_title, connected_by }
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table app_integrations enable row level security;
revoke all on app_integrations from anon, authenticated;

-- Jua Institute: "Give Your Voice" (Mozilla Common Voice) and voice tutoring savings.
-- See docs/voice-and-common-voice-plan.md.
--
-- 1. voice_contributions: a learner's own note that they contributed to Common Voice on a day.
--    Voluntary and for recognition only: it never counts toward a scholarship, a grade or access.
--    Nothing here is sent to Common Voice, and no audio is stored by Jua.
-- 2. voice_eval_consents: written consent records for volunteers whose clips are used to test
--    speech recognition inside Jua. No clip may be used without a row here that is not withdrawn.
-- 3. voice_usage_daily: seconds of speech each learner sends to speech-to-text per Kenya day,
--    for the daily voice limit. Counts only; no audio, no words.
-- Voice settings live in app_integrations, key 'voice' (all optional; defaults in apps/web/src/lib/voice.ts).

create table if not exists voice_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references platform_users(id) on delete cascade,
  day date not null,                                   -- Kenya date the learner contributed
  language text not null check (language in ('sw', 'luo', 'rw')),
  recorded integer not null default 0 check (recorded between 0 and 1000),   -- sentences spoken
  validated integer not null default 0 check (validated between 0 and 1000), -- clips listened to
  sentences integer not null default 0 check (sentences between 0 and 1000), -- sentences written
  at_hub boolean not null default false,
  confirmed_by text,                                   -- facilitator or admin email, for hub sessions
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, day, language),
  check (recorded + validated + sentences > 0)
);
create index if not exists voice_contributions_day_idx on voice_contributions (day desc);

create table if not exists voice_eval_consents (
  id uuid primary key default gen_random_uuid(),
  volunteer_ref text not null,                         -- a code, not a name: the signed paper form holds the name
  signed_on date not null,
  form_version text not null,                          -- e.g. 'eval-consent-v1' (docs/voice-eval-consent-form.md)
  languages text[] not null default '{}',
  age_confirmed_18_plus boolean not null,
  clip_count integer not null default 0,
  recorded_by text not null,                           -- staff email
  withdrawn_at timestamptz,                            -- set when the volunteer withdraws: delete their clips the same day
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists voice_usage_daily (
  user_id uuid not null references platform_users(id) on delete cascade,
  day date not null,
  stt_seconds integer not null default 0,
  primary key (user_id, day)
);

-- Adds seconds to today's total and returns the new total, in one step (no lost updates).
create or replace function add_voice_seconds(p_user uuid, p_day date, p_seconds integer)
returns integer language sql as $$
  insert into voice_usage_daily (user_id, day, stt_seconds) values (p_user, p_day, greatest(p_seconds, 0))
  on conflict (user_id, day) do update set stt_seconds = voice_usage_daily.stt_seconds + greatest(p_seconds, 0)
  returning stt_seconds;
$$;

alter table voice_contributions enable row level security;
alter table voice_eval_consents enable row level security;
alter table voice_usage_daily enable row level security;
revoke all on voice_contributions, voice_eval_consents, voice_usage_daily from anon, authenticated;
revoke all on function add_voice_seconds(uuid, date, integer) from anon, authenticated, public;

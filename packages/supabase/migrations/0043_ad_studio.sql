-- 0043: the Ad studio. Each ad is a list of scenes (a picture, the words the voice says, an
-- optional headline, a camera move), a voice, music and an end-card line. "Make the video"
-- renders it on GitHub (apps/video/scripts/ad/make-ad.mjs) in 9:16 and 16:9, saved in the
-- "lesson-videos" bucket under ads/. Run once in the Supabase SQL editor. Safe to run again.

create table if not exists ads (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'New ad',
  scenes jsonb not null default '[]',          -- [{ image, narration, headline, motion }]
  voice text not null default 'aura-2-thalia-en',
  music text not null default 'warm',          -- 'warm' (Jua's own music) or 'none'
  end_line text not null default 'Apply for Cohort 1',
  status text not null default 'draft' check (status in ('draft', 'queued', 'rendering', 'ready', 'failed')),
  output jsonb not null default '{}',          -- { vertical, wide, poster } public URLs
  error text,
  created_by text,
  rendered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table ads enable row level security;
revoke all on ads from anon, authenticated;
grant all on ads to service_role;
notify pgrst, 'reload schema';

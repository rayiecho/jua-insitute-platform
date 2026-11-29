-- Jua Institute: structured hub lessons (docs/LESSON_CONTENT_SPEC.md).
--
-- Lessons written as files in content/courses/** are loaded by
-- scripts/load-content.mjs into these columns. Existing lessons keep working
-- unchanged: they have no blocks and stay 'live'.
--
-- Safe to run more than once.

alter table curriculum_nodes
  add column if not exists external_id text,          -- the lesson file's id, e.g. itf-w01-l02
  add column if not exists goal text,                 -- one-sentence goal shown at the top
  add column if not exists duration_min integer,      -- planned minutes (hub sessions are 15)
  add column if not exists content_status text not null default 'live',
  add column if not exists blocks jsonb,              -- ordered lesson blocks (text, video, try, quiz, ...)
  add column if not exists glossary jsonb,            -- [{ en, sw }] tap-to-translate words
  add column if not exists tutor_notes text,          -- for the AI tutor only, never shown to learners
  add column if not exists captions_url text,         -- WebVTT captions for video_url
  add column if not exists poster_url text;           -- still image shown before the video plays

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'curriculum_nodes_external_id_key') then
    alter table curriculum_nodes add constraint curriculum_nodes_external_id_key unique (external_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'curriculum_nodes_content_status_check') then
    alter table curriculum_nodes add constraint curriculum_nodes_content_status_check
      check (content_status in ('draft', 'reviewed', 'live'));
  end if;
end $$;

-- Quiz scores from lesson quizzes, the starting test and the week-4 test.
-- One row per attempt, so progress between the two tests can be compared.
create table if not exists lesson_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references platform_users(id) on delete cascade not null,
  node_id uuid references curriculum_nodes(id) on delete cascade not null,
  score integer not null,          -- questions answered correctly (scored questions only)
  total integer not null,          -- scored questions in the quiz
  answers jsonb not null,          -- [{ q, chosen, correct }]
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
create index if not exists idx_lesson_quiz_attempts_user on lesson_quiz_attempts(user_id, node_id);

-- Same security rule as every other table (see 0015): server code only.
alter table lesson_quiz_attempts enable row level security;
revoke all on lesson_quiz_attempts from anon, authenticated;

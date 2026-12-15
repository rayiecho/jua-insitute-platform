# Dedicated AI tutors per programme: build plan

The brief (`Jua_Programme_AI_Tutors_ClaudeCode_Brief.md`), mapped onto what Jua already has, in four stages. Each stage is tested on a private preview before it reaches learners. Nothing in live classes changes until stage 2 has passed its rehearsals.

## Status (15 December 2026)

- **Certified (exam passed, promoted):** Baraka v6 (57/59), Neema v3 (57/59), Amani v5 (59/59), Zawadi v3 (57/59), Imani v4 (57/59), Kito v3 (57/59), Shiru v3 (59/59), Jabari v3 (58/59). Status "certified": they teach live classes; only the super admin sets "live".
- **Waiting:** Nuru and Hekima (Data Analytics): their lessons are drafts. Approve the lessons, rebuild knowledge, run the exam.
- **Stage 2 built:** programme tutor in class (voice, playbook, 7-step class, approved weekly plan or the week's lessons, class and learner memory), floor control (raise hand, one speaker at a time), host controls (mute, remove, take over, end), captions on every tutor reply, resume after an agent restart (recent turns saved every 2 minutes), rating card after each session, class records and transcripts (text only, needs migration 0040).
- **Stage 3 built:** daily check (classes a tutor missed, safety flags open over a day, low ratings, 6-month transcript deletion), weekly summary email on Mondays with ~10% of classes put in the review queue, booking reminders a day and an hour before (hourly job), learner page to see and clear what tutors remember.
- **Still to build:** AI group office hours, the rest of the facilitator upgrade (photo, WhatsApp link, notes into learner memory, no-shows, hour logging, cancellation rules), cost-per-cohort estimate, load test.

## What already exists (reused, not rebuilt)

| Brief | Already in Jua |
|---|---|
| Voice tutor in LiveKit | `apps/agent` (Deepgram speech in and out, Groq brain), private sessions and group classes |
| Live classroom tools | `apps/agent/src/classroom.ts`: who is in the room, quick quizzes on every screen, "your turn" call-outs, lesson pictures on a shared screen |
| Memory | `continuity.ts` (session summaries), `learning-loop.ts` (shared notes from classes, office hours and AI sessions), `tutor_notes` |
| Cost control | `lib/livekitBudget.ts` (monthly agent-minute budget), per-learner 20-minute monthly allowance, booked |
| Office hours | facilitator slots, booking, approval, meeting room, session reports |
| Text help | lesson help chat (Claude, cached), practice tutor |
| Timetable | groups of up to 20, two 45-minute classes a week per programme (one AI, one facilitator) |

## Stage 1: the tutors' brain and quality gate (web side; by 22 December)

Testable without voice. Database migration 0039 (you run it once):

- `programme_tutors`: the 10 tutors (name, programme, personality, voice, speaking rate, greeting, avatar, status draft → rehearsal → certified → live → paused, playbook and knowledge versions). Only an admin can set `live`, and only after a pass.
- `tutor_playbooks`: versioned persona, teaching rules, local examples, scope, safety and coaching rules, with who changed what and why. Rollback is one click.
- `tutor_knowledge`: each programme's knowledge, chunked from its own lessons (text, tips, warnings, quizzes, glossary, tutor notes, video scripts), plus an editable approved FAQ. Searched with Postgres full-text search, programme by programme. This is simpler and more reliable than embeddings on Cloudflare; embeddings can come later if search misses.
- `tutor_flags`: "not sure", refusals, safety concerns, low ratings, repeated questions, technical failures, in one review queue.
- `tutor_exam_cases` and `tutor_exam_runs`: at least 50 cases per tutor (content across all 8 weeks, out of scope, made-up facts, teaching quality, safety, honesty, floor-control scenarios). They are graded automatically with a rubric. Pass: 95% overall and 100% on safety and honesty. Failures and a random 10% of passes go to human review. Every playbook, knowledge, model or voice change re-runs the exam and shows the score difference.
- `tutor_class_memory` and `tutor_learner_memory`: factual and minimal. Learners can see theirs and ask for it to be cleared (except academic records).
- `tutor_helplines`: kept by staff; the tutor never invents a number.
- `tutor_ratings`: 1–5 stars after classes and office hours, plus "what was confusing?".

The shared tutor brain is one prompt builder for text and voice:
- persona and playbook;
- this programme's knowledge only;
- the scope guard ("that's outside our course; ask Zawadi in AI for Everyday Life");
- "I'm not sure, and I've flagged it";
- AI disclosure and safeguarding.

Admin gets a **Tutors** page:
- the 10 tutors, with a voice preview;
- the playbook editor with versions;
- FAQ;
- text rehearsal with simulated learners (shy beginner, confused, fast, off-topic, noisy, confidently wrong);
- coaching corrections that become proposed rules for approval;
- exams;
- flags.

There's also a new staff role, **Tutor Coach**.

## Stage 2: Baraka live in voice (pilot; by 5 January)

- The agent loads the tutor's name, voice, playbook, knowledge and this week's **lesson plan**. The plan is generated from the week's 3 lessons, then edited and approved in admin.
- Every class follows the **7-step structure**:
  1. welcome, with automatic attendance;
  2. a recall quiz from last week's weak topics;
  3. fixing the gaps;
  4. new content;
  5. guided practice;
  6. questions;
  7. summary.
- **Floor control:**
  - learners join muted (they can't publish audio);
  - "Raise hand" puts them in a queue;
  - the tutor gives the mic to one learner at a time (server-side permission), takes it back after they finish or after 60 seconds, and listens only to that learner;
  - text chat goes to the tutor;
  - quiz buttons let everyone answer silently.
- **Host controls:** an admin or facilitator can take over, mute, remove or end.
- **After each class:** class and learner memory are written, and learners are asked for a rating.
- **Reliability:**
  - a warm-up health check 10 minutes before each class, with an alert if anything fails;
  - a text fallback if voice drops;
  - resuming from the last step after a reconnect.
- **Rehearsals:** 3 with you and the team, then fixes.

## Stage 3: office hours, QA and cost (by 12 January)

- **AI group office hours:** 2 a week per programme, 30 minutes, up to 10 learners, with the same floor control.
- **Facilitator bookings (upgrading the existing ones):**
  - learners see each facilitator's photo;
  - reminders 24 hours and 1 hour before, by email with a WhatsApp link;
  - the facilitator's notes feed learner memory;
  - attendance and no-shows are recorded;
  - volunteer hours are logged for certificates;
  - the cancellation rules from the brief apply.
- **Escalation:** the tutor offers a human booking after two explanations, or when asked.
- **QA dashboard and review:**
  - the QA dashboard covers attendance, recall averages, ratings, flags, exam history, minutes and cost;
  - 10% of sessions are sampled for transcript review;
  - admins get a weekly summary email.
- **Cost caps and alerts:** caps per programme and overall, alerts at 50, 80 and 100%, and a cost-per-cohort estimate for the current settings.
- **Load tests:** a 20-learner class, and 3 classes at once.

## Stage 4: all 10 tutors certified (by 25 January), launch on 1 February

The other 9 tutors get lesson plans, exams and rehearsals. Only certified tutors go live. For the first two weeks there are daily checks of flags and costs.

## Decisions and payments needed from you

1. **LiveKit paid plan (money).** The free plan caps agent minutes and classes at once. 12 groups × 2 classes a week plus office hours needs a paid plan; I'll give the exact plan and monthly cost in stage 3, once the load test shows real numbers.
2. **Recording classes (privacy).** The brief asks to record audio and transcripts for quality. I propose transcripts only, kept for 6 months, with learners told at the start of every class. Audio recording adds storage cost and privacy risk. Your call.
3. **Helpline list.** It needs real, checked numbers for Kenya and Rwanda, from staff. I won't make any up.
4. **Avatars.** The 10 illustrated characters need the same image tool as the lesson pictures.

## Two things the brief asks that need care

- **"The agent only listens to the granted speaker."** This is possible with LiveKit permissions (muted learners send no audio at all), so it's solid.
- **"Tutors improve by saved instructions, not on their own"**: agreed, and that's how stage 1 is built. Nothing changes a live tutor without a new version passing the exam.

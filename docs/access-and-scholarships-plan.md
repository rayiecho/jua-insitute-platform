# Jua access model, Jua Foundation Scholarships and practice: build plan

Written 7 December 2026, after reading the code. It follows the brief "Jua Access Model, Jua Foundation
Scholarships, and Practice System" and the owner's three answers:

1. Scholarships cover **tuition only** (Full, 80%, 50%). The stipend, transport and data-support
   promises are removed from the site.
2. Payments: **both**. Manual M-Pesa / MTN MoMo confirmation works now; Paystack (already built,
   AfriVid's account) switches on by itself once `PAYSTACK_SECRET_KEY` is set in Cloudflare.
3. The new model applies to **everyone**, including learners who joined before 6 December 2026.
   (The old rule "enrolled before fees began = free" is removed.)

## Update 7 December 2026: one Jua fee for every course

The owner clarified: **US$50 is one Jua fee that opens every course**, not a price per course.
- Before the fee is covered (paid in full, or a scholarship with nothing left to pay, hub, staff), a learner
  studies **one course**; joining another is refused with a link to pay or apply (`canJoin` in lib/access).
- Weeks still open per course from the day the learner joined it; week 3+ needs an access status, which is
  now the learner's (payments, the fixed price and the scholarship are summed across all courses).
- One scholarship application per learner (the course it was sent from is kept for reporting).
- The **admission letter** is issued once the learner has an access status (a payment or a scholarship
  awarded). Scholars' admission letters show the award, what is still owed and the pay-by dates; the
  **award letter** is also downloadable from Documents. Letters already issued stay valid.
- Learners who joined before launch get one week of open access (until 14 Dec 2026) before the gate applies.

## What exists and is reused

| Exists | Reused for |
|---|---|
| `enrollments.enrolled_at` | the learner's own start date in a course (rolling weeks) |
| `course_weeks.week_number` (week 1 holds the welcome and starting test) | weekly unlock |
| `lib/learn/progress.ts` `isUnlocked` (used by the lesson page and every "complete" route) | the single server gate: lesson order **and** access |
| `payments` (receipts, voiding) | every confirmed payment, manual or Paystack |
| `checkouts`, `lib/paystack.ts`, `lib/checkout.ts` | Paystack payments, unchanged |
| `app_integrations` (key/value config, admin-editable) | the `access` settings (section 1 of the brief) |
| `notify()` (in-app notifications) and SES email | award notices, reminders |
| `/document/[kind]/[ref]` (printable documents with signatures) | the award letter (PDF via the browser's Save as PDF) |
| lesson `blocks` (quiz, try, text…) and `glossary` (en/sw) stored on `curriculum_nodes` | the practice area |
| `/api/practice-ai` (Claude with a Groq fallback) | AI tutor practice in text |

Not reused: `aid_applications` (empty; its tiers and statuses don't fit) is left in place, unused.
`course_funding` gains columns rather than a new table.

## Decisions made (not money or promises, so decided here)

- **Week 1 = the course's week 1**, which already holds the welcome lesson and starting test.
- **Rolling unlock:** week *n* opens at `enrolled_at + 7 × (n − 1)` days, Kenya time, at midnight of that day.
  Lesson order still applies inside open weeks.
- **Instalments without instalment rows:** a learner's price is fixed when they first choose how to pay
  (`course_funding.price_usd`). What they owe = price × (1 − scholarship %). Paid weeks are split into
  up to 3 blocks (default: weeks 3 onward split as evenly as possible; an admin can set the last week
  of each block per course). Each block costs `owed ÷ blocks`. Money paid so far decides how many
  blocks are open. Block 3 includes the certificate. A learner who pays the full amount gets all of it.
- **Grace:** a block's instalment is due the day its first week opens. Anyone who has already paid
  something keeps access to that block for `grace_days` (5) after it is due. A first payment (week 3)
  has no grace, but the 7-day **review extension** applies when a scholarship application is waiting.
- **Fund share** (20%) is recorded for payments by learners paying the **standard** price with no
  scholarship (not founding-price or partial-scholar payments): "full-price payments".
- **Commission** (20%) is recorded on every payment received from a learner a marketer referred,
  any price, instalments included.
- **Founding price** (US$25 for the first 100 paying online learners) is built, switched off.
  When on, it is offered only to learners with no scholarship, and the price is fixed for them once taken.
- **Hub learners:** an admin ticks "Hub learner" on a learner; with `hub_learners_free` on, they have
  full access.
- **Staff** (the owner's admin account and anyone given the admin role) are never charged.
- **Roles:** a new `staff_roles` table (email → `reviewer` or `admin`). The owner's email stays admin.
  Reviewers see Applications only; admins see everything.
- **Security:** all data is read and written on the server with the service key after checking who is
  signed in (the existing pattern). Every new table has Row Level Security on with **no** policies,
  so the public key can read nothing. Learners only ever get their own rows from the server.
- **Notices:** in-app notification plus email (SES). SMS / WhatsApp are not connected; the text is
  written so it can be sent there later.
- **Daily jobs** (offer expiry, reminders on days 10 and 13, inactivity reminders): a GitHub Actions
  schedule calls `/api/cron/access` once a day with `CRON_SECRET`. The same rules also run when the
  learner or admin opens a page, so nothing depends on the job running.
- **Text:** all learner-facing words for this feature live in `src/content/access-text.ts`
  (translation-ready).
- **Mobile app (Expo):** it is not used by learners today; the web app is the phone app. The access
  rules sit on the server (`isUnlocked`), so any client gets the same gate.
- **Voice notes** in the application go to a private storage bucket `scholarship-voice` (the owner
  creates the bucket; until then the voice option is hidden).
- **Tests:** the access rules are one pure function (`lib/access/rules.ts`) tested with Node's
  built-in test runner (`npm run test:access`, no new packages).

## Schema (migration `0026_access_and_scholarships.sql`)

- `platform_users.hub_learner boolean default false`
- `course_funding` + `price_usd numeric`, `founding boolean`, `instalments int` (1 or 3)
- `staff_roles (email pk, role reviewer|admin, created_at)`
- `scholarship_rounds (id, name, opens_at, closes_at, cap_full, cap_partial, created_at)`
  and seed: "January 2027 Founding Round", 1 Jan to 31 Mar 2027, 30 full, 100 partial
- `scholarship_applications (id, user_id, course_id, round_id, tier_requested full|p80|p50,
  answers jsonb, voice_path, status draft|submitted|under_review|awarded|accepted|declined|expired|withdrawn|paused|waitlisted,
  tier_awarded, score jsonb, reviewer_note, decided_by, decided_at, offer_expires_at, accepted_at,
  paused_at, created_at, updated_at)`
- `manual_payments (id, user_id, course_id, method mpesa|momo, code, amount, currency KES|RWF|USD,
  status pending|confirmed|rejected, payment_id, reviewed_by, reviewed_at, note, created_at)`
- `fund_ledger (id, payment_id unique, amount_usd, created_at)`
- `marketers (id, name, phone, email, active, created_at)`
- `referral_codes (code pk, user_id, marketer_id, created_at)`
- `referrals (user_id pk, code, created_at)`
- `commissions (id, payment_id unique, marketer_id, amount_usd, month, paid boolean, created_at)`
- `practice_cards (user_id, item_key, course_id, box int, due_on date, seen int, right int, pk(user_id,item_key))`
- `practice_days (user_id, course_id, day date, minutes int, items int, pk(user_id,course_id,day))`

Settings live in `app_integrations` key `access` (defaults in code, so nothing breaks before an admin saves).

## Screens

Learner (web, phone-first):
- Course home `/dashboard/courses/[slug]`: week path with locks and "Opens 12 Dec", a "Free: week 1 of 2 · 9 days left"
  banner, and the **Get access from Week 3** card (Apply · Pay in full · Pay in 3 parts).
- Week 3 gate on the lesson page: a friendly screen with the same three choices and "Your progress is saved."
- `/dashboard/access?course=…` (replaces `/dashboard/fees`, which redirects): status of access, the
  application, instalments, and how to pay (manual code form, or Paystack when on).
- `/dashboard/access/apply?course=…`: the 9-question form, saved as you go.
- Award letter `/document/award/[id]`, with Accept within 3 days.
- `/dashboard/practice` and `/dashboard/practice/[course]`: daily set, quizzes, flashcards, hands-on, AI tutor, weekly challenge, streak.

Admin `/admin/access` (replaces `/admin/aid`): Applications (list, filters, review with score breakdown),
Rounds, Payments (pending codes, instalments due, overdue), Fund, Referrals and commissions,
Funnel per course, Settings, Staff roles. Hub learner tick on the learner's admin page.

## Phases

1. Weekly unlock, 2 free weeks, week-3 gate, settings, course-home path and banner, tests.
2. Scholarship rounds, application form, scoring, review, award letter, accept/expire, slots, reminders, pause.
3. Practice area.
4. Manual payments, instalments in the gate, fund ledger, referrals and commissions, founding price.
5. Admin dashboard: funnel, payments, fund, referrals, settings, roles.

Each phase is built, checked on the dev server and on the live site, then published.

# Jua Institute: services and cost of one cohort

Prepared 13 December 2026 from the code, configuration and setting **names** in this repository (no secret values are shown), our own logged AI tutor costs, and current public price pages.

- **VERIFIED**: the service and how it is used come from the code, and the price comes from the provider's price page or our own measured usage. Sources are listed at the end.
- **ESTIMATED**: a usage assumption or an unconfirmed price. The assumption is written next to it.

Everything is in US dollars.

---

## 1. Service inventory

| # | Service | What it does in Jua | Plan today | Pricing unit | Free-tier limits | Where in the code |
|---|---|---|---|---|---|---|
| 1 | **Anthropic Claude** (`ANTHROPIC_API_KEY`) | First choice for: lesson help chat, AI marking of assignments and capstones, essay feedback, AI practice simulators, office-hour session reports. The model is `CLAUDE_MODEL` if set, otherwise **`claude-opus-5-5`** (it is not set today). | Pay as you go | Per token. Opus 5.5: $4 / 1M input, $20 / 1M output (cache reads $0.20 / 1M). Sonnet 5.5: $2 / $10. Haiku 5.5: $0.10 / $0.50. | None | `apps/web/src/lib/claude.ts`; used in `app/api/lesson-help`, `grade`, `lesson-essay`, `practice`, `practice-ai`, `lib/portal/meet.ts` |
| 2 | **Groq** (`GROQ_API_KEY`) | Backup when Claude can't answer. Main model for the website assistant and class-notes summaries. Whisper transcription of class and office-hour notes. Also the **AI tutor's voice "brain"** (`openai/gpt-oss-20b`). | Pay as you go | gpt-oss-20b: $0.17 / 1M input, $0.50 / 1M output. whisper-large-v3-turbo: $0.04 per hour of audio. | Limited free rate tier | `app/api/assistant`, `class-notes/lines`, `meet/notes`, `practice-ai/transcribe`, `lib/voice.ts`; agent `apps/agent/src/index.ts`, `providers.ts` |
| 3 | **Deepgram** (`DEEPGRAM_API_KEY`) | Speech-to-text (nova-2/3) and text-to-speech (Aura-2) for the live AI tutor. Also the narration of lesson videos. | Pay as you go | STT $0.0077 / min; Aura-2 TTS $0.030 / 1,000 characters | Sign-up credit only | `apps/agent/src/providers.ts`; `.github/workflows/lesson-videos.yml` |
| 4 | **LiveKit Cloud** (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`) | Hosts the AI tutor (agent deployed to LiveKit Cloud), the live rooms for AI tutor sessions and AI group classes, and the Jua room for office hours. | **Build (free)**, per the code comments | Agent session minutes ($0.01 / min beyond what the plan includes); WebRTC participant minutes; monthly plan fee | Build: 1,000 agent minutes and 5,000 WebRTC minutes a month, hard cap, about 5 agents at once | `apps/agent`, `.github/workflows/deploy-agent.yml`, `apps/web/src/app/api/livekit-token`, `api/meet`, `lib/livekitBudget.ts` |
| 5 | **Supabase** (URL, anon and service keys) | Database, sign-in (email codes), learner data, applications. The dashboard project is named "AfrividStudio's Project". | **Not visible from the code: check Billing.** The limits on the right are the Free plan's. | Pro $25 / month, then $0.125 per GB of database and $0.09 per GB of egress | Free: 500 MB database, 5 GB egress, 1 GB files, 50,000 monthly users; paused after a week idle; no daily backups | Everywhere (`apps/web/src/lib/supabase/*`) |
| 6 | **Cloudflare Workers** | Runs the whole web app (juainstitute.tech, elearn., admins.). The daily jobs worker. The inbox worker (info@ replies). Rate limiting. | **Workers Paid** (you confirmed) | $5 / month minimum; 10M requests and 30M CPU-ms included, then $0.30 / M requests and $0.02 / M CPU-ms | Free plan: 100,000 requests a day | `apps/web/wrangler.jsonc`, `apps/cron-worker`, `apps/email-worker` |
| 7 | **Cloudflare R2** (binding `MEDIA`) | Lesson videos, PDFs and learner assignment files (`media.juainstitute.tech`) | Pay as you go, inside the same account | $0.015 / GB-month stored; $4.50 / M writes; $0.36 / M reads; no download (egress) fees | A free monthly allowance exists, but I couldn't confirm its size | `apps/web/src/lib/media.ts`, `api/admin/media`, `api/lesson-submission/file` |
| 8 | **Cloudflare DNS, security, Email Routing** | The juainstitute.tech zone, firewall, and incoming mail to info@ | **Free** website plan | Free; paid plans are optional | 1 rate-limiting rule on Free | Cloudflare dashboard; `apps/email-worker` |
| 9 | **Amazon SES** (`AWS_SES_ACCESS_KEY_ID`, `AWS_SES_SECRET_ACCESS_KEY`, `AWS_SES_REGION`) | Every email Jua sends: codes, application and admission emails, team emails, Inbox replies, notifications | Pay as you go | $0.10 per 1,000 emails (pay-as-you-go rate). Newer accounts may be on the "Essentials" plan at about $0.16 per 1,000. | None | `apps/web/src/lib/email/send.ts`, `lib/email/outbox.ts` |
| 10 | **Paystack** (`PAYSTACK_SECRET_KEY`: the Jua business key is not added yet) | Online fee payments and headquarters gifts (card, M-Pesa) | New "Jua Institute" business, waiting for activation | M-Pesa 1.5%; local cards 2.9%; international cards 3.8%; no monthly fee | None | `apps/web/src/lib/paystack.ts`, `api/pay`, `lib/checkout.ts` |
| 11 | **M-Pesa / MTN MoMo (manual)** | Learners send money to Jua's number and give the transaction code; staff confirm it | No Paystack fee | The mobile-money operator's own merchant charges (depend on the account type) | n/a | `apps/web/src/lib/programme.ts` (`reportPayment`, `confirmPayment`) |
| 12 | **GitHub Actions** | Deploys the site and the AI tutor; builds lesson videos | Depends on the repository plan | Minutes beyond the free allowance | Private repositories: 2,000 minutes a month on GitHub Free | `.github/workflows/*.yml` |
| 13 | **YouTube Data API** (`YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`) | Posts lesson videos to YouTube | Free (daily quota) | Free | Daily quota | `app/api/admin/youtube/*`, `api/admin/videos/post-youtube` |
| 14 | **Domain juainstitute.tech** | The domain | Annual renewal (registrar not visible in the code) | Per year | n/a | Registrar account |
| 15 | **Mobile app (Expo, LiveKit React Native)** | An early mobile app | **Not published**: there is no `eas.json`, so EAS Build isn't set up | Free while unused | n/a | `apps/mobile` |
| 16 | **Analytics, error monitoring** | Visitor counts are our own (`page_views` table). No Sentry or similar is connected. | Free | n/a | n/a | `app/api/track` |

**Configured but not used by the running platform.** If any of these accounts carries a paid plan, it's money spent for nothing:

| Setting name | Where it is | What the code does with it |
|---|---|---|
| `OPENAI_API_KEY` | AI tutor `.env.local` and `.env.example` | Nothing; it appears only in a comment ("swap back to gpt-4o-mini") |
| `CARTESIA_API_KEY`, `CARTESIA_VOICE_ID` | AI tutor `.env.local` | Nothing; it appears only in a comment ("swap back to cartesia sonic-3") |
| `VERCEL_OIDC_TOKEN` | Web `.env.local` | Nothing: the site runs on Cloudflare, and there is no `vercel.json` |
| `AFRIVID_API_KEY` | AI tutor `.env.local` | Only an old script, `apps/video/scripts/generate-lesson-video.mjs`, which calls **Afrivid's** video API. The current video pipeline doesn't use it. This is also an Afrivid credential inside Jua's project. |
| `pub-aefea…r2.dev` image host | `apps/web/next.config.ts` | An older R2 public address. No page uses it any more. |

---

## 2. Usage for one cohort

Fixed inputs: **100 learners, 12 weeks (3 months).**

The measured cost of the live AI tutor, from our own logs (`scripts/voice_cost_report.mjs`, priced at today's rates), is **US$1.42 to US$1.98 per tutor-hour**. That covers LiveKit + speech-to-text + text-to-speech + the language model. The sample is small (13 sessions, 1.35 hours), so I use **US$2.00 per hour**. This is VERIFIED from our logs, but group classes with many speakers may cost more per hour.

Two scenarios:

- **A. The assumptions in your brief:**
  - 20-minute private AI session every week;
  - one live class a week;
  - two 15-minute office hours a week.
- **B. What Jua decided on 13 December 2026 (now built into the platform):**
  - 20-minute one-on-one AI coaching once a **month**;
  - two 45-minute group classes a week per programme, in weeks 1–8: one with a facilitator (Google Meet, free) and one with the AI tutor;
  - **one** 15-minute office hour a week;
  - 12 groups of up to 20.

### 2.1 Live AI tutor (voice)

| | Maths | Hours | Cost at $2 / h |
|---|---|---|---|
| **A** private sessions | 100 × 20 min × 12 weeks = 24,000 min | 400 h | **$800** (measured range $568–$792) |
| **B** one-on-one coaching | 100 × 20 min × 3 months = 6,000 min | 100 h | $200 |
| **B** AI group classes | 12 groups × 45 min × 8 weeks = 4,320 min | 72 h | $144 |
| **B total** | | 172 h | **$344** |

LiveKit agent minutes per month: **A ≈ 8,000**; **B ≈ 4,160** at the busiest (weeks 1–8). The free Build plan stops at 1,000.

### 2.2 Office hours (human, in the Jua room on LiveKit)

- **A:** 100 × 2 × 15 min × 12 = 36,000 min = **600 facilitator-hours**, about 72,000 participant-minutes (2 people per session).
- **B:** 100 × 1 × 15 min × 12 = 18,000 min = **300 facilitator-hours**, about 36,000 participant-minutes.
- **B, AI group classes:** about 150 programme places × 45 min × 8 = **54,000 learner-minutes** in LiveKit rooms.
- **LiveKit's price per participant-minute is TO CONFIRM** on livekit.com/pricing. I couldn't verify how many participant minutes the Ship plan includes. The Build plan includes 5,000.

### 2.3 Text AI (Claude first, Groq if Claude fails), ESTIMATED

Per-call token counts are estimates from the prompts in the code. Lesson help sends a system prompt of up to 24,000 characters (about 6,000 tokens). Output includes the model's thinking at the default "medium" effort.

| Feature | Calls per cohort (assumption) | Tokens per call (in / out) | Cost per call on Opus 5.5 | Cohort cost on Opus 5.5 |
|---|---|---|---|---|
| Lesson help chat | 5 questions per learner per week → 6,000 | 6,000 / 800 | $0.024 + $0.016 = $0.040 | **$240** |
| AI practice simulators | 10 turns per learner per week → 12,000 | 2,000 / 500 | $0.008 + $0.010 = $0.018 | **$216** |
| Marking (assignments, capstones) | 10 per learner → 1,000 | 4,000 / 1,500 | $0.016 + $0.030 = $0.046 | **$46** |
| Essay feedback | 8 per learner → 800 | 2,000 / 800 | $0.008 + $0.016 = $0.024 | **$19** |
| Office-hour session reports | A: 2,400 · B: 1,200 | 3,000 / 800 | $0.012 + $0.016 = $0.028 | A **$67** · B **$34** |
| **Total, text AI** | | | | **A ≈ $588 · B ≈ $555** |

The same work costs about half on Sonnet 5.5 (A ≈ $294) and about 1/40th on Haiku 5.5 (A ≈ $15).

**Groq** (ESTIMATED):
- **Website assistant:** about 3,000 chats × (1,500 in + 300 out) → about $1.20.
- **Class-notes transcription** (Whisper): A: 8 groups × 12 × 0.75 h = 72 h; B: 12 × 8 × 0.75 h = 72 h. At $0.04 / h, about $3.
- **Total:** about **$5**.

### 2.4 Applications (about 300 applicants) and email

- **Applicant emails:** about 6 each (code, received, decision, offer or admission, reminders) → 1,800.
- **Cohort emails:** learner notifications and digests, about 100 × 2 × 12 = 2,400. Team and Inbox email: about 300.
- **Total:** about **4,500 emails × $0.10–0.16 per 1,000 = $0.45–0.72**, ESTIMATED volume.
- **Sign-in codes** are sent by Supabase Auth, which is included in Supabase.

### 2.5 Hosting, database, storage (ESTIMATED usage)

- **Workers:** about 100 learners × 400 requests a day × 30 = 1.2M requests a month, well under the 10M included. CPU is about 1.2M × 25 ms = 30M CPU-ms, right at the included amount; overage, if any, is cents.
- **Supabase egress:** about 100 learners × 40 page loads a day × 90 days × about 60 KB of data per page ≈ **21.6 GB**. That's **over the Free plan's 5 GB**, so Pro ($25 a month) is needed. Pro also adds daily backups and removes the idle pause.
- **R2:** about 20 GB of videos and files → $0.30 a month, plus a few cents of operations: under $2 per cohort.
- **Admin and staff pages:** a handful of staff; included in the numbers above.

### 2.6 Payments (Paystack)

About $1,400 collected per cohort:
- all by M-Pesa: 1.5% = **$21.00**;
- all by local cards: 2.9% = $40.60;
- all by international cards: 3.8% = $53.20.

Money learners send by manual M-Pesa or MoMo has no Paystack fee; only the operator's merchant charges apply.

---

## 3. Cost table: one cohort (3 months)

| Service | Fixed per month | Variable, full cohort | **Total, scenario A** | **Total, scenario B (current plan)** | Status |
|---|---|---|---|---|---|
| Anthropic Claude (Opus 5.5, as configured) | $0 | see 2.3 | **$588** | **$555** | ESTIMATED usage; VERIFIED price |
| Live AI tutor (LiveKit agent + Deepgram STT/TTS + Groq LLM) | — | see 2.1 | **$800** | **$344** | VERIFIED per hour (our logs); ESTIMATED hours |
| LiveKit plan (Ship) | $50 (third-party sources; not confirmed on the official page) | the $0.01 per minute is already in the line above | $150 | $150 | ESTIMATED |
| LiveKit WebRTC minutes (office hours, AI classes) | — | 72,000 (A) / 90,000 (B) participant-min | **TO CONFIRM** | **TO CONFIRM** | Price not verified |
| Supabase Pro | $25 | egress and database within Pro | $75 | $75 | VERIFIED price; ESTIMATED need |
| Cloudflare Workers Paid | $5 | cents of overage at most | $15 | $15 | VERIFIED |
| Cloudflare R2 | — | about 20 GB | $2 | $2 | VERIFIED price; ESTIMATED size |
| Cloudflare DNS, security, Email Routing | $0 | — | $0 | $0 | VERIFIED (Free plan) |
| Groq (assistant, transcription, backup) | — | see 2.3 | $5 | $5 | ESTIMATED |
| Amazon SES email | — | about 4,500 emails | $1 | $1 | VERIFIED price; ESTIMATED volume |
| Domain juainstitute.tech | about $4 (a third of a .tech renewal, registrar unknown) | — | $12 | $12 | ESTIMATED |
| GitHub Actions | $0 if under the free minutes | — | $0 | $0 | ESTIMATED |
| Lesson video narration (Deepgram TTS) | one-off, not per cohort: about 150 lessons × 2,500 characters ≈ $11 | — | (one-off) | (one-off) | ESTIMATED |
| **Payment fees (Paystack, on $1,400)** | — | 1.5–3.8% | **$21–53** | **$21–53** | VERIFIED rates |
| **TOTAL** | **about $84 a month fixed** | | **≈ $1,670–1,700** + LiveKit WebRTC | **≈ $1,180–1,210** + LiveKit WebRTC | |

**What it means:** with the AI set as it is today (Opus 5.5 for every text feature), one cohort costs **about US$1,200 (B)**, which is **close to the about US$1,400 collected**. In scenario A it would be more than you collect.

The table counts services only. Facilitators' time (300–600 hours of office hours, plus classes) isn't included.

---

## 4. Risks and savings

### Things that break or start charging at 100 learners

1. **LiveKit Build (free) breaks.** It's a hard cap of 1,000 agent minutes a month, with about 5 AI sessions at once. Once the cap is reached, the AI tutor and AI classes **don't start at all**; there's no overage billing. Even plan B needs about 4,160 minutes a month. **Move to Ship (or higher) before 1 February 2027.**
2. **Supabase Free is too small** (if that's the current plan): about 21.6 GB of estimated egress against 5 GB, no daily backups, and a 500 MB database limit. Move to Pro before the cohort.
3. **Anthropic credit:** if the account runs out of credit, Claude stops answering. The code then falls back to Groq for chat, marking and practice, so learners still get answers, at lower quality. Set a monthly spend limit and an alert in the Anthropic Console.
4. **Cloudflare website plan (Free):** fine for 100 learners. One rate-limiting rule is allowed; it's being set up.
5. **GitHub Actions minutes:** only a risk if the repository is private on the Free plan and lesson-video builds run often.

### The biggest cost driver, and how to cut it

- **Scenario B (current): text AI on Claude Opus 5.5, about $555, nearly half the bill.** The code uses Opus 5.5 because `CLAUDE_MODEL` is not set. One setting change, `CLAUDE_MODEL` on the Cloudflare worker, cuts it:
  - **Haiku 5.5 for everything:** about **$15**, saving about $540. Answers may be less thorough, so test lesson help and marking on real examples first.
  - **Sonnet 5.5:** about $280, half the cost.
  - **A mix:** a cheaper model for chat and practice, which are 80% of the calls, and Opus kept for marking and session reports. This needs a small code change (one model per feature).
  - **Prompt caching** on the long, unchanging lesson-help system prompt: about 6,000 tokens repeated on every question. Cached input costs $0.20 instead of $4 per million on Opus. A small code change; it saves about 80% of lesson-help input.
  - **Lower "effort"** for chat and practice: fewer thinking tokens.
- **Scenario A: the weekly 20-minute private voice session ($800).** Jua already cut it to monthly (scenario B), which saves about $600. More levers already in the code:
  - **Local speech at the hub** (Piper TTS, Whisper on a hub computer): $0 per minute (`apps/agent/src/providers.ts`, `local` mode).
  - **Short replies and cached phrases** (already on).
  - **A text fallback** (lesson help chat) instead of voice when a learner's minutes run out.
- **AI group classes (about $144):** one agent per class serves 20 learners, about $0.10 per learner-hour. That's already efficient.

### Paid for but not used: please check these accounts' billing

- **OpenAI**, **Cartesia** and **Vercel** keys are set but not used by the platform. Cancel any paid plan on them.
- **Afrivid's API key** is in Jua's AI tutor settings, used only by an old video script. I recommend removing it from Jua's project and deleting that script, to keep Jua and Afrivid separate.
- **The old R2 public address** in `next.config.ts` can be removed.

---

## Sources

- Claude prices: Anthropic model table, cached 3 November 2026 (Opus 5.5 $4 / $20, Sonnet 5.5 $2 / $10, Haiku 5.5 $0.10 / $0.50 per million tokens).
- Voice cost per hour, and Deepgram, Groq and LiveKit per-minute prices: `apps/web/src/lib/voiceCost.ts` (prices checked 8 December 2026) and `scripts/voice_cost_report.mjs` (our own logged sessions).
- [LiveKit pricing](https://livekit.com/pricing), [LiveKit docs: pricing](https://docs.livekit.io/home/cloud/pricing/), [LiveKit quotas and limits](https://docs.livekit.io/home/cloud/quotas-and-limits/)
- [Supabase pricing](https://supabase.com/pricing), [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase)
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Cloudflare rates (R2)](https://www.cloudflare.com/rates/)
- [Amazon SES pricing](https://aws.amazon.com/ses/pricing/), [SES pricing plans announcement](https://aws.amazon.com/about-aws/whats-new/2026/07/amazon-ses-pricing-plans/)
- [Paystack Kenya pricing](https://paystack.com/ke/pricing), [Paystack transaction charges](https://support.paystack.com/hc/en-us/articles/360009881920-What-are-Paystack-s-transaction-charges)

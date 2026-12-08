# Voice at Jua: Common Voice and cheaper, better voice tutoring

Plan and decisions, written 2026-12-08 before and during the build. Results: `docs/voice-cost-report.md` (cost), `docs/voice-stt-results.md` (accuracy), `docs/voice-licences.md` (licences).

## What exists today (read before building)

**Live tutor** (`apps/agent`, LiveKit Agents for Node, hosted on LiveKit Cloud's free plan):
- **Speech to text:** Deepgram `nova-2`, streaming, `language: 'en'`.
- **Language model:** Groq `openai/gpt-oss-20b`, on Groq's free tier.
- **Text to speech:** Deepgram Aura-2 `aura-2-orpheus-en`.
- **Voice detection and interruption:** Silero VAD.
- **Context compaction:** at about 3,000 tokens (`compaction.ts`).
- **Classes:** scheduled group classes only, capped at 45 minutes. The Simli avatar is off.
- **Cost logging:** one row per session and component in `session_usage_log` (`cost-tracking.ts`).

**Lesson microphone** (`/api/practice-ai/transcribe`): Groq `whisper-large-v3-turbo`, one recording at a time. Audio is not stored.

**Measured baseline** (12 logged sessions, 1.3 hours, Aug–Dec 2026, repriced at today's list prices):

| Component | Cost per learner-hour | Share |
|---|---|---|
| **Total** | **$1.98** | 100% |
| Text to speech | $1.21 | 61% |
| LiveKit agent minutes | $0.60 | 30% |
| Speech to text | $0.13 | 6% |
| Language model | $0.04 | 2% |

The tutor's own voice is the biggest cost, not the model.

## Part 1: Give Your Voice (built)

**Facts checked against Mozilla's terms and API (2026-12-08):**
- Common Voice is open to people over 19. Anyone 19 or under needs a parent or guardian's consent and supervision.
- Contributions are released under CC0.
- Speaking and listening need no account. Writing sentences needs a Mozilla account.
- `sw`, `luo` and `rw` are all open for contributions. Dholuo's target is only 750 sentences.
- Mozilla asks that datasets are not re-posted, so we never commit Common Voice data to our repository.

**What was built:**
- **The page:** `/dashboard/voice` ("Give Your Voice" in the learner menu).
  - Speak, Listen and Write buttons for each language. They link to `commonvoice.mozilla.org/<lang>/speak|listen|write` and open in the browser.
  - A 4-step picture guide.
  - A privacy and age note.
  - The "I contributed today" form.
  - The learner's own history.
- **Facilitator confirmation:** an active facilitator or admin sees a "Hub session" box on the same page. It lists today's hub reports, each with a Confirm button. Facilitators have no other dashboard, so this needs no new screens.
- **Badge:** "Sauti Yetu (Our Voice)" on the profile, shown after any report.
- **Admin counter:** Admin → Voice shows learners and totals by language, and hub-confirmed reports.
- **Facilitator guide:** `docs/hub-common-voice-session.md`.
- **Database:** `voice_contributions` (migration `0027_voice.sql`).

**Rules kept:**
- Contributing is voluntary.
- The tables are not read by the scholarship score, grades or access code. The scholarship engagement score only reads lesson activity, and nothing there joins `voice_contributions`.
- Jua never records or uploads Common Voice audio, and never sends tutoring audio anywhere.

**Decision:** reports are self-declared and unverified (Mozilla gives no per-person API without an account link). They are for recognition only, so that is acceptable. Facilitators can confirm hub sessions.

## Part 2: Cheaper, better voice tutoring

### Phase A: Measure (built)

- **Cost logging:** already existed. Added a `settings` row per session that ran with any saving on, and a `tts_cached` row for characters replayed from saved audio. "Before" and "after" are both measured from real classes.
- **Prices:** one shared price table (`apps/web/src/lib/voiceCost.ts`), used by the report and Admin → Voice. Where sources disagree, the higher price is used.
- **Cost report:** `node scripts/voice_cost_report.mjs` writes the measured section of `docs/voice-cost-report.md`.
- **Test set:** 130 clips in `data/voice-eval/`. Audio is not in git; `manifest.jsonl` is.
  - 60 Kenyan Kiswahili (FLEURS `sw_ke`).
  - 40 Dholuo (FLEURS `luo_ke`).
  - 30 English (FLEURS `en_us`).
  - FLEURS is public read speech under CC BY 4.0, so it needs no consent records. `scripts/voice/fetch_testset.py` streams only the clips needed.
  - **Decision:** FLEURS rather than Common Voice test splits. Common Voice downloads need a Data Collective account, and Mozilla asks that the data is not mirrored. FLEURS has Kenyan speakers for both `sw` and `luo`.
  - **Gap:** no public, commercial-friendly set of **Kenyan-accented English** exists: AfriSpeech is NC, and the Kenyan English set we found is non-standard (impaired) speech. That slot needs consented hub volunteers; see "Needs your decision".
- **Consent records:** `voice_eval_consents` table, plus the paper form `docs/voice-eval-consent-form.md`.
- **Evaluation script:** `scripts/eval_stt.py` measures WER and speed for local Whisper, Groq Whisper and Deepgram on the same clips. It writes `docs/voice-stt-results.md`.

### Phase B: Quick savings (built, all behind Admin → Voice, all off by default)

| Saving | Built? | Why |
|---|---|---|
| **Short tutor replies** (about 2–3 sentences, more when asked) | ✅ | TTS is 61% of the cost and scales with reply length. Measured effect: see the cost report |
| **Fixed lines from saved audio** (3-minute warning, goodbye) | ✅ | The opening greeting is written by the model with learners' names, so it can't be fixed. Only two lines are truly fixed, so the saving is small (under 1%). Kept because it is free and safe |
| **Daily voice minutes per learner** | ✅ for the lesson microphone | That is the only per-learner voice feature. Live classes are already limited by their schedule and the 45-minute cap. On reaching the limit, the learner sees a friendly message and types instead |
| **Don't stream silence** | ✅ as an option | Deepgram streaming bills all the audio it is sent. Choosing **Groq Whisper** as the cloud speech-to-text option means the VAD cuts out speech, and only speech is sent and billed. It also understands Kiswahili, which nova-2 rejects |
| **Route simple turns to a cheaper model** | ❌ not built | The model is 2% of the cost. Routing would save under $0.01 per hour and risks worse answers. Revisit only if the model becomes a paid, larger share |
| **Compare STT plans and models** | ✅ | `docs/voice-stt-results.md` |

### Phase C: Jua Local pilot (built and measured on hub-class hardware)

- **Hub-class proxy:** this development laptop (Intel Core i5-1334U, 16 GB, no GPU), similar to a mid-range hub PC.
- **Local speech to text:** faster-whisper `small` and `medium` (int8, CPU). Results are in `docs/voice-stt-results.md`.
- **Local text to speech:** Piper. Only three English voices are cleared for commercial use: `en_US-ljspeech`, `en_US-libritts` (high) and `en_GB-northern_english_male`.
  - The only Kiswahili voice (`sw_CD-lanfrica`) has an unconfirmed licence, so Kiswahili TTS stays in the cloud for now.
  - Speed: 11 s of speech in about 2 s on this laptop.
- **Hub speech server:** `scripts/voice/local_server.py`, an OpenAI-compatible `/v1/audio/transcriptions` and `/v1/audio/speech` endpoint.
- **Provider switch** (`apps/agent/src/providers.ts`): STT and TTS are each `cloud`, `local`, or `hybrid` (hub first, cloud if it fails), set in Admin → Voice.
  - With no hub address set, everything stays on the cloud.
  - The LLM stays in the cloud: a model good enough to teach does not run on a hub CPU.
- **Note:** "local" only works when the tutor itself runs at the hub. A cloud-hosted tutor cannot reach a computer inside the hub's network.

### Phase D: Accent fine-tuning (later, only if needed)

Decide after Phase C numbers and after collecting Kenyan-English clips. If needed:
1. Fine-tune Whisper `small` on Common Voice `sw` and `luo` (CC0), plus consented hub clips.
2. Use a cloud GPU (about 4–8 GPU-hours for `small`).
3. Check existing open fine-tunes first. Many Swahili fine-tunes exist, but their training data must be cleared (`docs/voice-licences.md`). The one Dholuo fine-tune found has no licence.

## Results (2026-12-08)

**Accuracy on our 130-clip test set** (`docs/voice-stt-results.md`, word error rate, lower is better):

| | English | Kiswahili | Dholuo |
|---|---|---|---|
| Deepgram nova-2 (live tutor today) | 7% | refuses (HTTP 400) | refuses |
| **Deepgram nova-3** (same price) | 7% | **13%** | 92% |
| Deepgram nova-3, "multi" mode | n/a | 91% (multi does not include Kiswahili) | 87% |
| Groq Whisper large-v3-turbo (lesson microphone today) | 5% | 34% | 81% |
| Groq Whisper large-v3 | 5% | 36% | 85% |
| Local Whisper small, hub-class laptop CPU | 10% | 76% | 87% |
| Local Whisper medium, same CPU (slower than real time: 1.1–1.3×) | 7% | 56% | 84% |

- Cloud timings in that file include this office's mobile connection, so they measure our network more than the vendors.
- Local times are real CPU times.
- Whisper `medium` matches the cloud on English (7%) and is better on Kiswahili than `small` (56% vs 76%). But it runs slower than real time on this CPU (about 12–16 s for a 10–14 s clip), so it needs a graphics card for live use.

**What this means**
1. **Switch the live tutor to nova-3.** It is the same price, just as good at English, and it adds Kiswahili. Today a learner who answers in Kiswahili is not understood at all.
2. **No option can hear English and Kiswahili at the same time.** Admin → Voice sets one language for the tutor. English stays the default because the courses are taught in English.
3. **Dholuo is unsolved everywhere,** cloud included. Every clip learners give to Common Voice Dholuo moves this, and Phase D (fine-tuning on Common Voice `luo`) is the only path to a tutor that understands Dholuo.
4. **Jua Local is ready for English, not yet for Kiswahili or Dholuo.** English STT and TTS run on a hub PC at near-cloud accuracy for $0 per use. Kiswahili needs fine-tuning (Phase D) and a cleared Kiswahili voice.
5. **Short replies are the single biggest saving:** −76% of the tutor's spoken characters, about −47% of the cost per learner-hour.

## Recommended next steps

1. **Now, and free:** in Admin → Voice, turn on **Short tutor replies** and **Fixed lines from saved audio**, and set **Cloud speech to text = Deepgram nova-3**. Watch the next few classes. Then `node scripts/voice_cost_report.mjs` shows the measured "after".
2. **This month:** run the 15-minute Give Your Voice session at Ogwedhi with Dholuo. Dholuo's Common Voice target is only 750 sentences, so a handful of hub sessions makes a real dent.
3. **When volunteers agree:** collect about 50 Kenyan-English and 50 Kiswahili clips from adult hub volunteers with the signed consent form. That tests what our learners actually sound like.
4. **Phase D, in about 2–3 months,** once Common Voice `luo` and `sw` have grown and the volunteer clips exist:
   - fine-tune Whisper small on a rented GPU (about US$5–20 of compute);
   - measure it on the same test set.
5. **Jua Local hardware:** only after step 4 shows that local Kiswahili works, unless the hub's internet is the bigger problem.

## Needs your decision (money, privacy, promises)

1. **The daily microphone limit:** off until you set it. Suggested: 20 minutes a day.
2. **Collecting Kenyan-English test clips** from adult hub volunteers, with the signed paper form. The form's promises need your agreement: kept up to 3 years, deleted within 7 days of withdrawal, adults only. Nothing is collected until you say yes.
3. **Switching on the savings and nova-3 for real classes** (step 1 above). They are off until you switch them on in Admin → Voice.
4. **Hub hardware spend for Jua Local** (see below).

## Hub hardware note

See `docs/voice-cost-report.md` → "Jua Local hardware" for the measured speeds this is based on.

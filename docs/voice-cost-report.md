# Voice tutoring cost report

How much one hour of live AI tutoring costs, what each part costs, and what the savings in Admin → Voice change. The measured section is rewritten by `node scripts/voice_cost_report.mjs`. Everything below it is written by hand and dated.

<!-- measured:start -->
## Measured (2026-12-13, 114 usage rows, 13 sessions, first 2026-08-17)

Cost per hour of live tutoring (one tutor in one class), repriced at the list prices in `apps/web/src/lib/voiceCost.ts`.
Most logged sessions had one learner, so this is also the cost per learner-hour; a class of n learners divides it by n.

| Group | Sessions | Hours | LiveKit | Speech to text | Text to speech | Language model | **Total / hour** |
|---|---|---|---|---|---|---|---|
| Before (old settings) | 12 | 1.30 | $0.600 (30%) | $0.127 (6%) | $1.214 (61%) | $0.035 (2%) | **$1.977** |
| After: short_replies,cached_phrases,stt=cloud:deepgram3:en,tts=cloud | 1 | 0.05 | $0.600 (42%) | $0.389 (27%) | $0.346 (24%) | $0.080 (6%) | **$1.415** |

| Group | STT minutes / hour | TTS characters / hour | LLM tokens in / hour | LLM tokens out / hour | Characters replayed from saved audio / hour |
|---|---|---|---|---|---|
| Before (old settings) | 16.5 | 40,481 | 126,323 | 27,737 | 0 |
| After: short_replies,cached_phrases,stt=cloud:deepgram3:en,tts=cloud | 50.5 | 11,538 | 387,319 | 28,940 | 0 |

Prices used: LiveKit $0.01/agent-minute; STT {"nova-2":0.0077,"nova-3":0.0077,"whisper-large-v3-turbo":0.0006666666666666666,"whisper-large-v3":0.00185,"local":0} $/min; TTS {"aura-2":0.03,"aura-1":0.015,"local":0} $/1k chars; LLM {"gpt-oss-20b":[0.17,0.5],"llama-3.1-8b-instant":[0.05,0.08]} $/M tokens (in, out).
<!-- measured:end -->

## Before and after (2026-12-08)

**Before** is measured from 12 real sessions (above). **After** is a projection from measurements made today. Once real classes run with the savings switched on, the script measures "After" directly, and those numbers replace this projection.

| Per learner-hour | Before (measured) | After: savings on, cloud (projected) | Jua Local at the hub (projected) |
|---|---|---|---|
| LiveKit agent minutes | $0.60 | $0.60 | $0.00 (self-hosted LiveKit server, Apache-2.0) |
| Speech to text | $0.13 (nova-2, English only) | $0.13 (nova-3: same price, adds Kiswahili) | $0.00 (Whisper small on the hub PC, English) |
| Text to speech | $1.21 | **$0.29** (short replies: −76% characters) | $0.00 (Piper, English) |
| Language model | $0.04 | $0.02 (shorter context and replies) | $0.02 (stays in the cloud) |
| **Total** | **$1.98** | **≈ $1.04 (−47%)** | **≈ $0.02 + hardware** |

**How the "after" numbers were measured**
- **Short replies:** `apps/agent/scripts/measure-replies.ts` ran the real group-class system prompt with the live tutor's model (Groq gpt-oss-20b) and the class tools.
  - It used 12 typical learner turns, run twice, with and without the rule.
  - Average spoken reply: **1,324 → 316 characters (−76%)**. Longest: 4,085 → 848.
  - Model tokens per conversation also fell: input −56%, output −56%.
  - Without the rule, the tutor sometimes wrote markdown tables, which the voice reads aloud. The rule fixes that too.
- **Saved audio for fixed lines:** about 130 characters per class, under 1% of the voice cost. It is kept because it is free and harmless.
- **nova-3:** the same list price as nova-2 ($0.0077/min regular). It understands Kiswahili (13% word error) where nova-2 refuses it.
- **Lesson microphone (Groq Whisper, $0.04 per hour of speech):** too cheap to matter for cost. The daily limit is there to protect against abuse, not to save money.

**What is left, and what it means**
- After the savings, **LiveKit's agent fee is the largest part (about 58%)**. It is free up to 1,000 agent-minutes a month on the current plan.
- The only ways to cut it are fewer or larger classes (the cost per learner falls with every learner in the room) or running LiveKit ourselves at the hub.
- A class of 5 learners with the savings on costs **about $0.21 per learner-hour**.

## Jua Local hardware

All numbers are measured on the development laptop (Intel Core i5-1334U, 10 cores, 16 GB RAM, no graphics card). That is a fair stand-in for a mid-range hub PC.

| Task | Model | Speed on this laptop | Good enough? |
|---|---|---|---|
| Speech to text, English | Whisper small (int8) | 4.0 s for a 9.6 s clip (0.41× real time) | ✅ 10% word error, close to the cloud's 5–7% |
| Speech to text, English | Whisper medium (int8) | 11.9 s for a 9.6 s clip (1.2× real time) | ⚠️ 7% word error, as good as the cloud, but too slow without a graphics card |
| Speech to text, Kiswahili | Whisper small / medium | 6.0 s / 16 s for a 14 s clip | ❌ 76% / 56% word error. Kiswahili stays on the cloud (nova-3, 13%) until fine-tuning (Phase D) |
| Speech to text, Dholuo | any option | n/a | ❌ Nothing works yet: 81–92% word error everywhere, cloud included. This is the gap Common Voice contributions and Phase D address |
| Text to speech, English | Piper en_US-ljspeech (public domain) | 1.9 s for 11 s of speech (0.18× real time), after a ~9 s warm-up once at start | ✅ |
| Text to speech, Kiswahili | n/a | n/a | ❌ No Kiswahili voice is cleared for commercial use (docs/voice-licences.md) |

A 2-second wait for the tutor to hear a learner is acceptable for a lesson, but not for quick back-and-forth. One laptop-class PC can serve about **2 learners talking at the same time**.

**Suggested hub speech server.** These are estimates: check local prices before buying.
- **4 hub computers at once, English, CPU only:** a mini PC with an 8-core AMD Ryzen 7 (or Intel Core i7, 12th generation or newer) and 32 GB RAM. About US$550–750 in Nairobi. It runs Whisper small and Piper for 4 learners, plus a self-hosted LiveKit server.
- **More learners, larger models, or faster replies:** a desktop with an NVIDIA RTX 3060 12 GB (or better). About US$900–1,200. It runs Whisper large-v3-turbo (the same accuracy as the cloud) for 10 or more learners at under 0.5 s.
- **Power:** a UPS (about US$100–150), because power cuts end a class.
- **The internet is still needed for the language model.** At a few kilobytes per turn, a mobile data bundle is enough, and Jua Local removes the heavy audio traffic.

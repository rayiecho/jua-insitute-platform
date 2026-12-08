# Voice: licences of every model, voice and dataset

Jua charges course fees, so every use is **commercial**. Rule: **nothing with a non-commercial (NC) licence ships**, and anything whose licence we could not confirm is treated as "do not ship" until it is confirmed in writing.
Checked 2026-12-08 against each project's own model card, licence file or terms (links below).

## In use or cleared to use

| What | Used for | Licence | Commercial use | Source checked |
|---|---|---|---|---|
| Mozilla Common Voice (all languages) | Learners contribute on Mozilla's site; possible future fine-tuning data | CC0 1.0 (public domain) | ✅ Yes. Mozilla asks that datasets are **not re-posted or mirrored**: download from the Mozilla Data Collective only, never commit to our repo | Common Voice terms, github.com/mozilla/legal-docs `prod/en/common_voice_terms.md` |
| Google FLEURS (sw_ke, luo_ke, en_us test splits) | Our STT test set (130 clips) | CC BY 4.0 | ✅ Yes, with attribution: "FLEURS, Conneau et al. 2022, Google" | huggingface.co/datasets/google/fleurs (licence tag) |
| OpenAI Whisper weights (small, medium, large-v3, large-v3-turbo) | Local STT at the hub; Groq-hosted STT | MIT | ✅ Yes | github.com/openai/whisper LICENSE |
| faster-whisper (SYSTRAN) | Runs Whisper on the hub CPU | MIT | ✅ Yes | github.com/SYSTRAN/faster-whisper |
| CTranslate2 | Engine under faster-whisper | MIT | ✅ Yes | github.com/OpenNMT/CTranslate2 |
| Piper (piper-tts 1.9, OHF-Voice/piper1-gpl) | Local TTS engine at the hub | GPL-3.0-or-later | ✅ Yes. We run it unmodified as a separate program on our own computers. If we ever **distribute** it (e.g. ship it inside an app), its source must go with it | `pip show piper-tts` |
| Piper voice **en_US-ljspeech** (medium/high) | Local English TTS | LJ Speech dataset: public domain; trained from scratch | ✅ Yes | rhasspy/piper-voices MODEL_CARD |
| Piper voice **en_US-libritts** (high) | Local English TTS, alternative | LibriTTS: CC BY 4.0; trained from scratch | ✅ Yes, with attribution | rhasspy/piper-voices MODEL_CARD |
| Piper voice **en_GB-northern_english_male** (medium) | Local English TTS, male | Dataset CC BY-SA 4.0 (OpenSLR 83); base model CC0 | ✅ Yes, with attribution; share-alike applies if we change and share the voice itself | rhasspy/piper-voices MODEL_CARD |
| Silero VAD | Detecting speech (already in the tutor) | MIT | ✅ Yes | github.com/snakers4/silero-vad |
| jiwer | WER in the evaluation script | Apache-2.0 | ✅ Yes (internal tool) | PyPI |
| Deepgram, Groq, LiveKit Cloud | Cloud STT/TTS/LLM/rooms (paid APIs) | Commercial terms of service | ✅ Yes (we pay for them) | Vendor terms |

## Not allowed (non-commercial or unclear): do not ship

| What | Why not |
|---|---|
| Piper voices built on **en_US-lessac** (lessac itself, libritts_r, and any voice whose card says "fine-tuned from lessac") | The Blizzard 2013 lessac data is licensed for research only and explicitly excludes commercial speech products. Check each voice's "Training" line before using it |
| Piper **en_US-ryan**, **en_US-hfc_male**, **en_US-hfc_female** | CC BY-NC-SA 4.0 datasets |
| Piper **en_GB-alan** | "All rights reserved, not licensed for commercial use" |
| Piper **sw_CD-lanfrica** (the only Kiswahili Piper voice) | Dataset licence is only "see URL" and the page does not state it; a third-party listing says personal and non-commercial use only. **Do not ship until Lanfrica confirms commercial use in writing** |
| Meta MMS-TTS / MMS-ASR (Kiswahili, Dholuo) | CC BY-NC 4.0 |
| AfriSpeech-200 (African-accented English) | CC BY-NC-SA 4.0 |
| CLEAR-Global/Kenyan-Swahili-Speech | CC BY-NC 4.0 |
| Community Whisper fine-tunes on Hugging Face (Swahili, Dholuo) | Many say Apache-2.0 or MIT, but each one's training data must also be checked (several used NC data). Check each card **and** its datasets before use. `NjeriKahoro/whisper-small-dholuo` states no licence: not usable as is |

## How to add something new

1. Find the model card or licence file on the project's own page, not a third-party listing.
2. Check what it was **trained from** (base model and datasets). An open licence on the model does not clean an NC dataset underneath it.
3. Add a row above with the link and the date.

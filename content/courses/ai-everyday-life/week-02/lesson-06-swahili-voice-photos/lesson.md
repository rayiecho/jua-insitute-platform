---
id: "aie-w02-l06"
course: "ai-everyday-life"
week: 2
order: 6
title: "Swahili, voice and photos"
goal: "You will chat with AI in Swahili, use your voice, and ask questions about a photo."
duration_min: 15
status: "draft"
glossary:
  - en: "voice"
    sw: "sauti"
  - en: "photo"
    sw: "picha"
  - en: "microphone"
    sw: "kipaza sauti"
  - en: "language"
    sw: "lugha"
---

:::video
script: video-script.md
:::

:::text
**Languages:** many AI assistants understand **Swahili**, **Kinyarwanda** and other languages. Just type in your language, or say "Answer in Swahili." Answers in English are often more accurate, so for important things you can compare both.

**Voice:** tap the **microphone** 🎤 and speak your question. Good if typing is slow, or for practising speaking.

**Photos:** tap the **camera** or **+** and add a picture. You can ask:

- "What does this sign say? Translate it into Swahili."
- "What might be wrong with this maize leaf?" (then check with an agricultural officer)
- "Explain this maths problem step by step."

**Data:** voice and photos use more data than text. Use Wi-Fi at the hub when you can.
:::

:::illustration
src: images/voice-photo.webp
alt: "A farmer photographing a maize leaf with his phone to ask an AI"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A middle-aged farmer in a green maize field holding his phone close to a maize leaf to take a photo, his young daughter beside him watching curiously."
:::

:::warning
Don't send photos of IDs, bank cards, or people who haven't agreed. Photos you send may be stored by the company.
:::

:::try
type: ai-chat-sim
mode: "multimodal"
instructions: "Try other ways to talk to the practice AI."
start:
  sample_photos: ["maize-leaf.webp", "maths-problem.webp", "english-sign.webp"]
tasks:
  - id: "swahili"
    text: "Ask a question in Swahili (for example: \"Nieleze jinsi ya kupanda sukuma wiki.\")."
    check: "language_used:sw"
  - id: "voice"
    text: "Use the microphone to ask a question by voice."
    check: "voice_used"
  - id: "photo"
    text: "Add the maths problem photo and ask the AI to explain it step by step."
    check: "photo_sent:maths-problem"
  - id: "translate"
    text: "Add the English sign photo and ask for a Swahili translation."
    check: "photo_sent:english-sign"
:::

:::quiz
- q: "Can you ask AI questions in Swahili?"
  options: ["Yes, many assistants understand Swahili", "No, only English", "Only in Chinese"]
  answer: "Yes, many assistants understand Swahili"
  why: "For important things, compare with English."
- q: "Which photo should you NOT send to an AI?"
  options: ["Your ID card", "A maths problem", "A maize leaf"]
  answer: "Your ID card"
  why: "ID photos can be stored and misused."
- q: "Which uses the most data?"
  options: ["Sending photos and voice", "Sending a short text", "Reading an answer"]
  answer: "Sending photos and voice"
  why: "Use Wi-Fi when you can."
- q: "Typing is slow for you. What can you use?"
  options: ["The microphone, to speak your question", "A bigger screen", "Nothing"]
  answer: "The microphone, to speak your question"
  why: "Tap the microphone and speak."
- q: "For important things, why compare the Swahili answer with the English one?"
  options: ["English answers are often more accurate", "Swahili answers are always wrong", "AI can't read Swahili"]
  answer: "English answers are often more accurate"
  why: "Comparing both helps you check."
- q: "The AI says what might be wrong with your maize leaf. What next?"
  options: ["Check with an agricultural officer", "Spray anything right away", "Pull out all the maize"]
  answer: "Check with an agricultural officer"
  why: "AI helps you understand; experts confirm."
:::

:::tutor
Sample photos in the simulator are Jua's own illustrations. Crop or advise on real learner photos only if they contain no personal information.
AI plant-disease guesses can be wrong: always point to an agricultural extension officer for confirmation.
:::

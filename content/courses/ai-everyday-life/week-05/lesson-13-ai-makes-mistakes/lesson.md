---
id: "aie-w05-l13"
course: "ai-everyday-life"
week: 5
order: 13
title: "When AI is wrong: checking facts"
goal: "You will recognise when AI may be wrong and check facts with trusted sources."
duration_min: 15
status: "draft"
glossary:
  - en: "fact"
    sw: "ukweli"
  - en: "source"
    sw: "chanzo"
  - en: "check"
    sw: "hakiki"
  - en: "trusted"
    sw: "kuaminika"
---

:::video
script: video-script.md
:::

:::text
AI writes answers that **sound** confident, even when they are wrong. Sometimes it **invents** facts, names, dates, laws or website links. This is sometimes called a **hallucination**.

**Be extra careful with:**

- dates, numbers, prices and fees,
- names of people, laws and organisations,
- recent news (AI may not know what happened recently),
- health, legal and money advice.

**How to check:**

1. Ask the AI: "**Where does this information come from?**" Then check that source yourself.
2. Search for it on a **trusted website**: government (.go.ke, .gov.rw), a school, a known news site.
3. **Ask a person** who knows: a teacher, health worker, chief, agent.
4. If two good sources agree, you can trust it more.
:::

:::illustration
src: images/fact-check.webp
alt: "A learner comparing an AI answer with a trusted book and website"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a hub table comparing her phone screen with an open textbook and a laptop, a magnifying glass in her hand, a thoughtful expression."
:::

:::tip
Confident words don't make a fact true. Check anything important.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "The practice AI answered three questions. One answer has a mistake. Find it."
start:
  answers:
    - id: "a1"
      q: "What is the capital of Kenya?"
      ai: "Nairobi."
      correct: true
    - id: "a2"
      q: "How many days are in a leap year?"
      ai: "366 days."
      correct: true
    - id: "a3"
      q: "Which lake is Kisumu on?"
      ai: "Kisumu is on the shore of Lake Naivasha."
      correct: false
tasks:
  - id: "find"
    text: "Tap the wrong answer."
    check: "error_found:a3"
  - id: "right"
    text: "Type the correct answer."
    check: "answer_matches:Lake Victoria"
  - id: "source"
    text: "Choose a trusted source you could use to check it."
    check: "answer_checked"
:::

:::quiz
- q: "Can AI invent facts that sound true?"
  options: ["Yes", "No, never", "Only in Swahili"]
  answer: "Yes"
  why: "So check important facts."
- q: "Which is a trusted source for Kenyan government information?"
  options: ["A .go.ke government website", "A random WhatsApp forward", "A stranger's comment"]
  answer: "A .go.ke government website"
  why: "Official sources are more reliable."
- q: "Two trusted sources agree. What does that mean?"
  options: ["You can trust it more", "It's definitely false", "Nothing"]
  answer: "You can trust it more"
  why: "Agreement between good sources builds confidence."
- q: "What is it called when AI invents facts?"
  options: ["A hallucination", "A prompt", "A follow-up"]
  answer: "A hallucination"
  why: "Confident words don't make a fact true."
- q: "Why be careful asking AI about recent news?"
  options: ["AI may not know what happened recently", "News is always secret", "AI can't read"]
  answer: "AI may not know what happened recently"
  why: "Check trusted news sites."
- q: "Who could you ask to check a fact?"
  options: ["A teacher, health worker or chief", "A stranger online", "Nobody"]
  answer: "A teacher, health worker or chief"
  why: "People who know are a good source."
:::

:::tutor
Kisumu is on Lake Victoria (Winam Gulf). Show learners how to search and recognise official websites.
:::

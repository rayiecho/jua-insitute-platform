---
id: "aie-w05-l15"
course: "ai-everyday-life"
week: 5
order: 15
title: "Fair or unfair? Bias in AI"
goal: "You will notice when AI answers are one-sided or unfair, and ask for better ones."
duration_min: 15
status: "draft"
glossary:
  - en: "bias"
    sw: "upendeleo"
  - en: "fair"
    sw: "haki"
  - en: "stereotype"
    sw: "dhana potofu"
  - en: "represent"
    sw: "wakilisha"
---

:::video
script: video-script.md
:::

:::text
AI learned from text and pictures made by people, mostly from rich countries and in English. So it can repeat **unfair ideas** (**bias**).

**Examples:**

- Ask for a picture of "a doctor" and get only men; "a nurse" and get only women.
- Answers that assume everyone has a car, a bank account, or electricity all day.
- Ideas about Africa that are old-fashioned or only about poverty.
- Weaker answers in Swahili, Dholuo or Kinyarwanda than in English.

**What you can do:**

- **Notice it:** "Is this fair? Does it fit people like me?"
- **Ask for better:** "Give examples from rural Kenya." / "Include women and men."
- **Don't use AI alone** for decisions about people: who to hire, who gets a loan, who is to blame.
:::

:::illustration
src: images/fair-ai.webp
alt: "A diverse group of African professionals: a woman doctor, a male nurse, a farmer, an engineer"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly group portrait of East African people in different jobs standing together: a woman doctor with a stethoscope, a male nurse, a young woman engineer with a helmet, an older farmer with a hoe, all smiling."
:::

:::tip
Your life and your village matter. If the AI's examples don't fit, tell it about your world.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "Look at the practice AI's answer and improve it."
start:
  question: "Give me ideas for a young person to save money."
  ai_answer: "1. Drive your car less to save fuel. 2. Cancel some streaming subscriptions. 3. Move savings into an investment account at your bank."
tasks:
  - id: "spot"
    text: "Is this answer a good fit for a young person in a rural village? Choose Yes or No."
    check: "answer_matches:no"
  - id: "why"
    text: "Type why it doesn't fit."
    check: "answer_given"
  - id: "better"
    text: "Ask the AI for ideas that fit a young person in rural Kenya or Rwanda."
    check: "follow_up_sent:context"
:::

:::quiz
- q: "Why can AI be biased?"
  options: ["It learned from human-made text that can be unfair", "It hates people", "It's always fair"]
  answer: "It learned from human-made text that can be unfair"
  why: "It can repeat unfair ideas."
- q: "The AI's examples don't fit your village. What do you do?"
  options: ["Tell it about your world and ask again", "Accept them", "Stop using AI forever"]
  answer: "Tell it about your world and ask again"
  why: "Give it your context."
- q: "Should AI alone decide who gets a job?"
  options: ["No, people must decide fairly", "Yes, it's always fair", "Only for big companies"]
  answer: "No, people must decide fairly"
  why: "Decisions about people need human judgement."
- q: "What is bias?"
  options: ["Unfair ideas the AI can repeat", "A kind of data bundle", "A fast answer"]
  answer: "Unfair ideas the AI can repeat"
  why: "AI learned from text made by people."
- q: "An answer assumes everyone has a car. What do you do?"
  options: ["Ask for examples that fit your life", "Buy a car", "Believe it"]
  answer: "Ask for examples that fit your life"
  why: "Tell the AI about your world."
- q: "Why might AI answer better in English than in Dholuo?"
  options: ["It learned mostly from English text", "Dholuo is not a language", "English is always right"]
  answer: "It learned mostly from English text"
  why: "That's one kind of bias."
:::

:::tutor
Discuss respectfully; avoid blaming any group. Celebrate the learners' own knowledge of their communities.
:::

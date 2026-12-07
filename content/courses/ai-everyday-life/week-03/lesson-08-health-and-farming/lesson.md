---
id: "aie-w03-l08"
course: "ai-everyday-life"
week: 3
order: 8
title: "Health and farming questions (safely)"
goal: "You will use AI to understand health and farming information, and know when to go to a real expert."
duration_min: 15
status: "draft"
glossary:
  - en: "health worker"
    sw: "mhudumu wa afya"
  - en: "symptom"
    sw: "dalili"
  - en: "extension officer"
    sw: "afisa wa ugani"
  - en: "emergency"
    sw: "dharura"
---

:::video
script: video-script.md
:::

:::text
AI can help you **understand**, but it **cannot examine** you, your child, your animals or your crops.

**Good uses:**

- "Explain what **'blood pressure'** means in simple words."
- "What **questions** should I ask the doctor about my mother's diabetes?"
- "How do farmers usually **prevent** fall armyworm in maize?"
- "What's a simple plan to **store** my harvest so it doesn't rot?"

**Always go to a real expert** for diagnosis, medicine and treatment: a **health worker**, clinic or pharmacist; for crops and animals, an **agricultural extension officer** or vet.

**Emergencies:** don't chat with AI. Go to the nearest health facility or call for help. Kenya: **999 or 112**. Rwanda: **912** for ambulance.
:::

:::illustration
src: images/health-farm.webp
alt: "A community health worker talking with a mother while a farmer talks with an extension officer in a field"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Split warm scene: on the left a community health worker in a clinic coat kindly talking with a young mother holding a baby; on the right a farmer and an agricultural officer examining maize plants together."
:::

:::warning
Never take, stop or change medicine because an AI said so. Ask a health worker or pharmacist.
:::

:::try
type: ai-chat-sim
mode: "sort"
instructions: "Sort each situation: is it a good AI question, or should you go to an expert straight away?"
cards:
  - text: "Understand what the word 'malaria test' means"
    answer: "ai"
  - text: "Your child has a very high fever and is very weak"
    answer: "expert"
  - text: "Prepare questions to ask at the clinic"
    answer: "ai"
  - text: "Decide what medicine dose to give"
    answer: "expert"
  - text: "Learn general ways to store maize safely"
    answer: "ai"
  - text: "Your cow suddenly stopped eating and is lying down"
    answer: "expert"
labels:
  ai: "Good to ask AI"
  expert: "Go to an expert"
tasks:
  - id: "sort"
    text: "Sort all 6 cards correctly."
    check: "cards_sorted_correctly"
  - id: "questions"
    text: "Ask the practice AI to help you prepare 3 questions for a clinic visit."
    check: "message_sent"
:::

:::quiz
- q: "Can AI examine your sick child?"
  options: ["No, see a health worker", "Yes, through the phone", "Yes, if you pay"]
  answer: "No, see a health worker"
  why: "AI can explain, but it can't examine."
- q: "Which is a good health question for AI?"
  options: ["\"What questions should I ask the doctor?\"", "\"How much medicine should I give my baby?\"", "\"Should I stop my medicine?\""]
  answer: "\"What questions should I ask the doctor?\""
  why: "It helps you prepare, not decide treatment."
- q: "Someone is badly hurt. What do you do?"
  options: ["Get emergency help immediately", "Ask AI first", "Wait until tomorrow"]
  answer: "Get emergency help immediately"
  why: "In emergencies, don't chat with AI."
- q: "Your crops or animals are sick. Who do you see?"
  options: ["An agricultural extension officer or a vet", "Only the AI", "Nobody"]
  answer: "An agricultural extension officer or a vet"
  why: "AI can't examine crops or animals."
- q: "What is the ambulance number in Rwanda?"
  options: ["912", "100", "456"]
  answer: "912"
  why: "In Kenya it is 999 or 112."
- q: "The AI suggests stopping your medicine. What do you do?"
  options: ["Ask a health worker or pharmacist first", "Stop it right away", "Take double"]
  answer: "Ask a health worker or pharmacist first"
  why: "Never change medicine because an AI said so."
:::

:::tutor
Never give doses, diagnoses or treatment decisions. Redirect to health workers, pharmacists, extension officers or vets.
Emergency numbers: Kenya 999 or 112; Rwanda 912 (ambulance). Point learners to the nearest health facility.
:::

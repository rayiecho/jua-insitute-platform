---
id: "aie-w04-l10"
course: "ai-everyday-life"
week: 4
order: 10
title: "Messages, CVs and letters"
goal: "You will use AI to draft a CV and a formal letter, then edit them so they are true and sound like you."
duration_min: 15
status: "draft"
glossary:
  - en: "CV"
    sw: "wasifu"
  - en: "letter"
    sw: "barua"
  - en: "draft"
    sw: "rasimu"
  - en: "edit"
    sw: "hariri"
  - en: "formal"
    sw: "rasmi"
---

:::video
script: video-script.md
:::

:::text
AI is a great **writing helper**, but **you** must make the final version true and personal.

**For a CV:** give the AI your real facts: education, jobs, volunteering, skills. Ask: "Turn this into a one-page CV for a shop assistant job."

**For a letter:** say who it's for, why, and the tone. "Write a polite letter to the chief asking for a meeting about the broken water point. Keep it under 150 words."

**Then edit:**

1. **Is everything true?** AI sometimes adds skills or dates you never gave. Delete anything false.
2. **Does it sound like you?** Change fancy words you wouldn't use.
3. **Check names, dates and phone numbers** carefully.

Never lie on a CV. Employers check.
:::

:::illustration
src: images/cv-writing.webp
alt: "A young man editing his CV on a hub computer"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at a computer in a rural learning hub, carefully editing a document, a printed page and a pen beside him, a facilitator giving a thumbs-up in the background."
:::

:::tip
Ask the AI: "What's missing from my CV for this job?" It may remind you of things you forgot, like volunteering.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Draft a CV with the practice AI, then fix it."
start:
  facts_card: "Name: Otieno. Finished Form 4 in 2024. Helped at uncle's shop for 1 year: sales, stock, M-Pesa payments. Volunteer at church youth group. Speaks English, Swahili, Dholuo."
tasks:
  - id: "draft"
    text: "Ask the AI to write a one-page CV for a shop assistant job, using only the facts on the card."
    check: "message_sent"
  - id: "false"
    text: "The draft includes one thing that isn't on the card. Find it and delete it."
    check: "false_claim_removed"
  - id: "edit"
    text: "Change at least one sentence so it sounds more like you."
    check: "draft_edited"
  - id: "missing"
    text: "Ask the AI what's missing for this job."
    check: "message_sent>=2"
:::

:::quiz
- q: "The AI added a skill you don't have to your CV. What do you do?"
  options: ["Delete it", "Keep it, it looks good", "Add more"]
  answer: "Delete it"
  why: "Never lie on a CV."
- q: "What should you give the AI for a letter?"
  options: ["Who it's for, why, and the tone", "Only the word letter", "Your PIN"]
  answer: "Who it's for, why, and the tone"
  why: "Clear details give a better letter."
- q: "After the AI writes a draft, who makes the final version?"
  options: ["You", "The AI", "Nobody"]
  answer: "You"
  why: "Check it's true and sounds like you."
- q: "What should you give the AI for a CV?"
  options: ["Your real facts: school, jobs, volunteering, skills", "Skills you wish you had", "Your friend's CV"]
  answer: "Your real facts: school, jobs, volunteering, skills"
  why: "Never lie on a CV: employers check."
- q: "The letter uses fancy words you'd never say. What do you do?"
  options: ["Change them to your own words", "Keep them: they sound smart", "Send it to everyone"]
  answer: "Change them to your own words"
  why: "It should sound like you."
- q: "What useful question can you ask about your CV?"
  options: ["What's missing from my CV for this job?", "Can you invent a degree?", "Can you change my name?"]
  answer: "What's missing from my CV for this job?"
  why: "It may remind you of things you forgot, like volunteering."
:::

:::tutor
The simulator's draft deliberately adds one false claim (for example, "Diploma in Business Management"). Praise learners who catch it.
:::

---
id: "da2-w03-l09"
course: "data-collection-visualisation"
week: 3
order: 9
title: "Pilot testing: try it before you collect"
goal: "You will test your survey with a few people, find problems, and fix them before real collection."
duration_min: 15
status: "draft"
glossary:
  - en: "pilot"
    sw: "majaribio ya awali"
  - en: "feedback"
    sw: "maoni"
  - en: "confusing"
    sw: "kutatanisha"
  - en: "timing"
    sw: "muda"
  - en: "revise"
    sw: "kurekebisha"
---

:::video
script: video-script.md
:::

:::text
**Never collect real data with an untested survey.** A **pilot test** with 3–5 people catches problems while they're cheap to fix.

**How to pilot:**
1. Ask 3–5 people **like your real respondents** (not just your classmates).
2. Watch them answer, or interview them, and **time it**.
3. Ask afterwards:
   - "Was any question confusing?"
   - "Was any answer option missing?"
   - "Was anything uncomfortable to answer?"
4. **Check the data** that came out in the sheet: is it clean and easy to analyse?
:::

:::illustration
src: images/pilot.webp
alt: "A young researcher watching a friend fill in a survey on a phone, with a stopwatch on the table"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small table outside a village shop with a phone survey being filled in by a young man while a young woman researcher watches with a notebook and a simple stopwatch, both relaxed, daylight."
:::

:::text
**Common problems pilots find:**
- A question people understand **differently** than you meant
- A **missing option** ("I share a phone with my sister")
- The survey takes **too long** (aim for under 10 minutes)
- Skip logic that **doesn't work**
- Answers that come out **messy** in the sheet (e.g. people type ages as "twenty")

**Fix, then pilot again** if the changes are big. Keep a short note of what you changed and why.

**Don't include pilot answers** in your final data. Delete them or mark them as "pilot".
:::

:::tip
If more than one pilot person asks "What does this mean?" about the same question, rewrite it.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Pilot your survey from Lesson 7 with the practice AI. It will play a rural youth respondent and tell you what was confusing."
start:
  assistant_name: "Jua Practice AI"
  persona: "pilot_respondent"
tasks:
  - id: "paste"
    text: "Paste your survey questions and ask the AI to answer as a pilot respondent."
    check: "message_sent"
  - id: "confusing"
    text: "Ask: \"Which questions were confusing or missing an option?\""
    check: "message_sent>=2"
  - id: "notes"
    text: "In the notes box, list 3 changes you'll make."
    check: "notes_written"
:::

:::quiz
- q: "How many people do you need for a pilot test?"
  options: ["About 3–5 people like your respondents", "Everyone in the population", "Nobody"]
  answer: "About 3–5 people like your respondents"
  why: "A few is enough to find problems."
- q: "What should you do with pilot answers?"
  options: ["Delete them or mark them as pilot", "Mix them with real data", "Publish them"]
  answer: "Delete them or mark them as pilot"
  why: "Keep final data clean."
- q: "A good survey length for community respondents is…"
  options: ["Under about 10 minutes", "Two hours", "As long as possible"]
  answer: "Under about 10 minutes"
  why: "Respect people's time."
:::

:::tutor
Play the pilot respondent realistically: misread one ambiguous question, point out a missing option, and comment on length.
:::

---
id: "aie-w03-l09"
course: "ai-everyday-life"
week: 3
order: 9
title: "Planning with AI"
goal: "You will use AI to plan a budget, a study timetable and a meal, then adjust the plan to fit your real life."
duration_min: 15
status: "draft"
glossary:
  - en: "plan"
    sw: "mpango"
  - en: "budget"
    sw: "bajeti"
  - en: "timetable"
    sw: "ratiba"
  - en: "meal"
    sw: "mlo"
---

:::video
script: video-script.md
:::

:::text
AI is a good **first draft** planner. Give it your real details and limits.

**Examples:**

- **Budget:** "I earn about 6,000 shillings a week from my stall. Help me make a simple weekly budget for food, transport, savings and school fees. Show it as a table."
- **Study timetable:** "I help on the farm from 6 to 9 in the morning and go to school until 4. Make me an evening study plan for maths and English, 5 days a week."
- **Meals:** "Plan 3 cheap, healthy family dinners using foods from a rural Kenyan market: sukuma wiki, beans, ugali, eggs, omena."

**Then adjust:** the AI doesn't know your life fully. Change anything that doesn't fit, and **check the maths** with a calculator.
:::

:::illustration
src: images/planning.webp
alt: "A young woman planning her week with a notebook, phone and calculator"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a small table in her home, a notebook with a simple table, a phone and a calculator beside her, a basket of vegetables nearby, morning light through the window."
:::

:::tip
Ask the AI: "What questions should I answer so you can make a better plan?" It will tell you what details it needs.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Use the practice AI to plan a weekly budget (example amounts)."
start:
  context_card: "Income: 6,000 a week. Must pay: food, transport, school fees savings. Wants to save something too."
tasks:
  - id: "ask"
    text: "Ask the AI for a weekly budget table using the details on the card."
    check: "prompt_has:context"
  - id: "check"
    text: "Check the maths: does the budget add up to 6,000? Type the total."
    check: "answer_matches:6000"
  - id: "adjust"
    text: "Ask the AI to change one thing to fit your real life (for example, more for transport)."
    check: "follow_up_sent:fix"
:::

:::quiz
- q: "What should you give the AI to get a good plan?"
  options: ["Your real details and limits", "Nothing", "Your PIN"]
  answer: "Your real details and limits"
  why: "More details, better plan."
- q: "The AI made a budget. What should you check?"
  options: ["That the numbers add up", "Nothing", "The colours"]
  answer: "That the numbers add up"
  why: "AI can make maths mistakes."
- q: "The plan doesn't fit your life. What do you do?"
  options: ["Ask it to change, or change it yourself", "Follow it anyway", "Throw away your phone"]
  answer: "Ask it to change, or change it yourself"
  why: "AI makes a first draft; you decide."
- q: "What kind of plan does AI make well?"
  options: ["A first draft that you adjust", "A perfect final plan", "A plan that knows your whole life"]
  answer: "A first draft that you adjust"
  why: "You make the final plan."
- q: "How can AI help you give better details?"
  options: ["Ask it: \"What questions should I answer so you can make a better plan?\"", "Type less", "Use only emojis"]
  answer: "Ask it: \"What questions should I answer so you can make a better plan?\""
  why: "It tells you what details it needs."
- q: "For a study timetable, what should you tell the AI?"
  options: ["Your real day: farm work, school, chores", "Nothing", "Your password"]
  answer: "Your real day: farm work, school, chores"
  why: "A plan must fit your real life."
:::

:::tutor
Amounts are examples. The simulator checks the learner's total; if the AI's table doesn't add up, praise the learner for catching it.
:::

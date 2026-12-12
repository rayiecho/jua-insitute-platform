---
id: "aie-w05-l21"
course: "ai-everyday-life"
week: 5
order: 21
title: "Planning your project with real numbers"
goal: "You will use AI to draft a simple project plan and budget, then check every number yourself so it's realistic."
duration_min: 15
status: "draft"
glossary:
  - en: "plan"
    sw: "mpango"
  - en: "budget"
    sw: "bajeti"
  - en: "cost"
    sw: "gharama"
  - en: "estimate"
    sw: "makadirio"
  - en: "milestone"
    sw: "hatua muhimu"
---

:::video
script: video-script.md
:::

:::text
A good idea needs a plan: **what** you'll do, **when**, **who** helps, and **how much** it costs.

**Ask AI for a first draft:**
> "I want to start a small vegetable seedling business in a village in Kisumu County. Make a simple 3-month plan with weekly steps and a list of things I'll need to buy. Keep it simple."

**Then make it real:**
1. **Check every price yourself.** AI doesn't know today's prices in your market. Ask at the shop, the agrovet or the market.
2. **Check the maths.** AI can make calculation mistakes. Add up the totals yourself or with a calculator or spreadsheet.
3. **Add what AI forgot:** transport, phone airtime, your time, and things going wrong.
4. **Set milestones:** small goals with dates, like "first 100 seedlings sold by week 6".

| Item (example) | AI's guess | Real price I found |
|---|---|---|
| Seed packets | 300 | 450 |
| Seedling trays | 500 | 600 |
| Water and transport | not listed | 400 |

A plan with **real numbers** is the kind of plan mentors, funders and scholarship committees take seriously.
:::

:::illustration
src: images/plan-notebook.webp
alt: "A learner comparing an AI plan on screen with real prices written in a notebook"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at a hub computer comparing a plan on the screen with handwritten prices in a notebook, a calculator and seed packets on the table."
:::

:::warning
Never copy AI's numbers into a budget without checking them. A plan with made-up numbers can lose you money and trust.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "The practice AI made this example budget for a seedling business. Find the mistakes and fix the plan."
start:
  assistant_name: "Jua Practice AI"
  ai_answer: "Seed packets 300 + Seedling trays 500 + Watering can 250 = Total 950. You will sell 200 seedlings at 20 each = 2,000, so profit is 1,250."
  known_issues: ["The total is wrong: 300 + 500 + 250 = 1,050, not 950.", "Transport and water costs are missing.", "Prices are guesses and must be checked locally.", "It assumes every seedling sells."]
tasks:
  - id: "maths"
    text: "Find the maths mistake and write the correct total."
    check: "issue_found:total"
  - id: "missing"
    text: "Name one cost the AI forgot."
    check: "issue_found:missing_cost"
  - id: "assumption"
    text: "Name one assumption that may not be true."
    check: "issue_found:assumption"
  - id: "milestone"
    text: "Write one milestone with a date for your own project."
    check: "answer_given"
:::

:::quiz
- q: "Where should the prices in your budget come from?"
  options: ["Real prices you checked locally", "Whatever AI says", "Random guesses"]
  answer: "Real prices you checked locally"
  why: "AI doesn't know today's prices in your market."
- q: "AI adds 300 + 500 + 250 and gets 950. What's correct?"
  options: ["1,050", "950", "1,000"]
  answer: "1,050"
  why: "Always check AI's maths."
- q: "What is a milestone?"
  options: ["A small goal with a date", "The total budget", "A type of seed"]
  answer: "A small goal with a date"
  why: "Milestones show progress."
:::

:::tutor
All prices are examples. Encourage learners to visit real shops or markets, or call a supplier, to fill in their 'real price' column. This builds the realistic prototype or plan expected in the mission phase.
:::

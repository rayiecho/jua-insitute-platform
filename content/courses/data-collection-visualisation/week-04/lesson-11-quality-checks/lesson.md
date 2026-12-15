---
id: "da2-w04-l11"
course: "data-collection-visualisation"
week: 4
order: 11
title: "Checking data quality while collecting"
goal: "You will check incoming data every day to catch errors early, while you can still fix them."
duration_min: 15
status: "draft"
glossary:
  - en: "quality"
    sw: "ubora"
  - en: "daily check"
    sw: "ukaguzi wa kila siku"
  - en: "outlier"
    sw: "thamani isiyo ya kawaida"
  - en: "missing"
    sw: "inayokosekana"
  - en: "correct"
    sw: "kusahihisha"
---

:::video
script: video-script.md
:::

:::text
Don't wait until the end to look at your data. **Check it every day** during collection, so you can fix problems while you can still reach respondents.

**Daily quality checks:**
1. **Count**: how many responses today? Are you on track?
2. **Missing answers**: which questions are often skipped? Is a question confusing?
3. **Impossible or odd values (outliers)**: age 3, or 25 hours online per day, or data spend of 50,000 KES a week.
4. **Duplicates**: the same person entered twice?
5. **Consistency**: someone with "No smartphone" who reports 5 hours online per day?
6. **Balance**: are you getting enough women, each village, each age group?
:::

:::illustration
src: images/quality-checks.webp
alt: "A supervisor and an enumerator reviewing today's survey data on a phone in the evening"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Evening on a veranda, a supervisor and a young enumerator sitting together looking at a phone showing a table with a few cells marked amber (no readable text), a lantern glowing nearby, focused but friendly."
:::

:::text
**Use your Level 1 skills:** sort, filter, COUNTIF and conditional formatting make daily checks quick.
> =COUNTIF(D:D, "Ogwedhi") → responses from Ogwedhi so far
> Conditional formatting: highlight hours online > 12

**Fix problems quickly:** re-train an enumerator, rewrite a confusing question (and note the date of the change), or go back to a respondent to clarify.

**Never "fix" data by guessing.** Mark odd values as "to check", not by changing them.
:::

:::tip
Make a 'Daily check' tab in your sheet with live counts per village and gender. One glance tells you if collection is on track.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "You're the supervisor. Check the 40 responses from the youth survey (fictional data)."
tasks:
  - id: "village"
    text: "Use COUNTIF: how many responses from Ogwedhi?"
    check: "formula_used:COUNTIF;answer_equals:5"
  - id: "balance"
    text: "Which village has the most responses?"
    check: "answer_equals:Nyang'oma"
  - id: "consistency"
    text: "Filter Has smartphone = No. What is the Hours online per day for all of them? (should be consistent)"
    check: "answer_equals:0"
  - id: "action"
    text: "Ogwedhi has few responses. What would you do as supervisor? (write 1–2 sentences)"
    check: "answer_given"
:::

:::quiz
- q: "Why check data every day during collection?"
  options: ["To fix problems while you can still reach respondents", "To finish faster", "It's not useful"]
  answer: "To fix problems while you can still reach respondents"
  why: "Early fixes are cheap."
- q: "Someone with 'No smartphone' reports 5 hours online daily. What kind of problem is this?"
  options: ["A consistency problem", "A perfect answer", "A chart error"]
  answer: "A consistency problem"
  why: "Check it."
- q: "You find an odd value. What do you do?"
  options: ["Mark it 'to check' and verify", "Change it to a normal number", "Delete the whole dataset"]
  answer: "Mark it 'to check' and verify"
  why: "Never guess."
:::

:::tutor
In youth_survey_responses.csv (fictional): Ogwedhi 5, Koru 11, Muhoroni 10, Nyang'oma 14 responses; everyone without a smartphone has 0 hours online. Discuss sampling balance (Ogwedhi under-represented).
:::

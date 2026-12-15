---
id: "da2-w02-l04"
course: "data-collection-visualisation"
week: 2
order: 4
title: "Question types"
goal: "You will choose the right type of question for each piece of information you need."
duration_min: 15
status: "draft"
glossary:
  - en: "closed question"
    sw: "swali la majibu maalum"
  - en: "open question"
    sw: "swali la wazi"
  - en: "multiple choice"
    sw: "chaguo nyingi"
  - en: "scale"
    sw: "kipimo"
  - en: "option"
    sw: "chaguo"
---

:::video
script: video-script.md
:::

:::text
The **type** of question decides what data you get, and how easy it is to analyse.

| Type | Example | Gives you |
|---|---|---|
| **Yes/No** | "Do you own a smartphone?" | Easy % |
| **Single choice** | "Which village do you live in?" (choose one) | Counts per category |
| **Multiple choice** | "Which apps do you use? (tick all)" | Counts per option |
| **Number** | "How old are you?" | Averages, ranges |
| **Scale** | "How confident are you using a computer? 1–5" | Averages, change over time |
| **Open text** | "What would make it easier to learn online?" | Rich ideas, harder to count |

**Closed questions** (the first five) are quick to answer and easy to analyse. **Open questions** give deeper understanding but take longer to analyse. Use **mostly closed, a few open**.
:::

:::illustration
src: images/question-types.webp
alt: "A survey form on a phone showing checkboxes, a slider and a text box"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A close-up of a phone screen showing a simple survey layout with round option buttons, tick boxes, a 1–5 scale and a text box (no readable words), held by a young person's hand, soft background."
:::

:::text
**Good options for closed questions:**
- **Cover every answer**: add "Other (please say)" and "Prefer not to say" where needed.
- **Don't overlap**: age groups "16–20, 21–25, 26–30", not "16–20, 20–25".
- **Same order every time**, for scales (1 = Not at all, 5 = Very).

**Numbers or categories?** Collect **exact numbers** when you can (age 23), so you can group them later. You can't un-group "21–25" back into exact ages.
:::

:::tip
Ask yourself for each question: what chart or number will I make from this? If you can't say, change the question or cut it.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "A learner wrote these survey options. Find the problems."
start:
  assistant_name: "Jua Practice AI"
  ai_answer: "Q1 Age: 15–20 / 20–25 / 25–30. Q2 Main phone use: WhatsApp / Facebook (no other options). Q3 'Tell us everything about your phone use' (open text, required). Q4 Confidence: 1 = Very confident ... 5 = Not confident, but Q5 uses 1 = Not at all ... 5 = Very."
  known_issues: ["Q1 age groups overlap (20 and 25 appear twice).", "Q2 is missing options like Calls, TikTok and 'Other'.", "Q3 is too broad and shouldn't be required.", "Q4 and Q5 scales run in opposite directions, which confuses people."]
tasks:
  - id: "issues"
    text: "Find at least 3 problems."
    check: "issue_found>=3"
  - id: "fix"
    text: "Rewrite Q1 and Q2 correctly."
    check: "answer_given"
:::

:::quiz
- q: "Which question type is easiest to turn into a percentage?"
  options: ["Yes/No", "Open text", "A long essay"]
  answer: "Yes/No"
  why: "Count yes, divide by total."
- q: "Which age groups are correct?"
  options: ["16–20, 21–25, 26–30", "16–20, 20–25, 25–30", "Young, old"]
  answer: "16–20, 21–25, 26–30"
  why: "No overlaps."
- q: "Why collect exact age instead of age groups?"
  options: ["You can group exact numbers later, but not the other way", "It's shorter", "Groups are illegal"]
  answer: "You can group exact numbers later, but not the other way"
  why: "Keep detail where you can."
:::

:::tutor
Encourage mostly closed questions with 1–2 open ones. Check scale direction consistency.
:::

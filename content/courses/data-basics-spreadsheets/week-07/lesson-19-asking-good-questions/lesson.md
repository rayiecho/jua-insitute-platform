---
id: "da1-w07-l19"
course: "data-basics-spreadsheets"
week: 7
order: 19
title: "Asking good questions of data"
goal: "You will turn a vague goal into specific questions that data can answer."
duration_min: 15
status: "draft"
glossary:
  - en: "question"
    sw: "swali"
  - en: "specific"
    sw: "mahususi"
  - en: "measure"
    sw: "kipimo"
  - en: "decision"
    sw: "uamuzi"
  - en: "goal"
    sw: "lengo"
---

:::video
script: video-script.md
:::

:::text
Data analysis starts with a **question**, not with a spreadsheet. A vague question gives a vague answer.

| Vague | Specific (answerable with data) |
|---|---|
| "How is the shop doing?" | "What were total sales in January, and which product earned the most?" |
| "Do customers like M-Pesa?" | "What share of January sales were paid by M-Pesa?" |
| "Are students doing well?" | "How many Form 2 students scored below 50 in Maths, and in which class?" |

**A good data question is:**
1. **Specific**: what exactly, where, and when
2. **Measurable**: there's a number or category in the data that answers it
3. **Useful**: the answer helps someone **decide** something
:::

:::illustration
src: images/good-questions.webp
alt: "A young woman and a shop owner discussing questions written on sticky notes beside a laptop"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small shop back room, a young woman and a middle-aged shop owner looking at colourful sticky notes with simple question-mark drawings on the wall, a phone with a chart on the table, engaged discussion, warm light."
:::

:::text
**Start with the decision.** Ask the person you're helping: "What decision are you trying to make?"
- Mama Akinyi: "Should I make more juice or more tea?"
- Questions: Which earns more money in total? Which sells more units? Which has more customers?

**Then check you have the data.** If the data can't answer it (e.g. "Why do customers prefer tea?"), you may need to **collect new data**, like asking customers. You'll learn that in Level 2.
:::

:::tip
Write 3–5 questions before opening the spreadsheet. It keeps your analysis focused and saves time.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Mama Akinyi says: 'I want to grow my shop.' Write 4 specific, measurable questions her sales data could answer. Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 30
  max_words: 120
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write 4 specific questions."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Can each question be answered with her sales data?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve your questions yourself."
    check: "draft_revised"
:::

:::quiz
- q: "Which question is specific and measurable?"
  options: ["What share of January sales were paid by M-Pesa?", "Do people like the shop?", "Is business good?"]
  answer: "What share of January sales were paid by M-Pesa?"
  why: "It names what, when and a measure."
- q: "What should you ask first when helping someone with data?"
  options: ["What decision are you trying to make?", "What colour should the chart be?", "How many rows are there?"]
  answer: "What decision are you trying to make?"
  why: "Decisions shape questions."
- q: "Your data can't answer 'Why do customers prefer tea?'. What now?"
  options: ["Collect new data, like asking customers", "Make up a reason", "Ignore the question"]
  answer: "Collect new data, like asking customers"
  why: "Some questions need new data."
:::

:::tutor
In feedback_only mode, never rewrite the learner's questions. Help them make each question specific, measurable and useful.
:::

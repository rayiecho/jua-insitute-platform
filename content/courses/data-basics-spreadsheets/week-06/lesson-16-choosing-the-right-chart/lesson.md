---
id: "da1-w06-l16"
course: "data-basics-spreadsheets"
week: 6
order: 16
title: "Choosing the right chart"
goal: "You will choose the right chart for your question: column, bar, line or pie."
duration_min: 15
status: "draft"
glossary:
  - en: "chart"
    sw: "chati"
  - en: "compare"
    sw: "kulinganisha"
  - en: "trend"
    sw: "mwenendo"
  - en: "share"
    sw: "sehemu"
  - en: "axis"
    sw: "mhimili"
---

:::video
script: video-script.md
:::

:::text
A good chart answers **one question** at a glance. Choose the chart by your **question**:

| Your question | Best chart | Example |
|---|---|---|
| **Compare** amounts between groups | **Column** or **bar** | Sales by product |
| How something **changes over time** | **Line** | Maize price each month |
| **Parts of a whole** (few parts) | **Pie** (use carefully) or stacked bar | Cash vs M-Pesa share |
| **Ranking** many items with long names | **Horizontal bar** | Villages by number of learners |

**Column charts** are the safest choice for most comparisons. **Line charts** are for time. **Pie charts** only work with 2–4 parts; with more, use a bar chart.
:::

:::illustration
src: images/chart-types.webp
alt: "Four simple chart shapes side by side: column, line, pie and horizontal bar, in gold and amber"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A clean illustration of four small charts on a light background: a column chart, a rising line chart, a two-slice pie chart and a horizontal bar chart, in warm gold and amber tones, no text."
:::

:::text
**Every chart needs:**
- A clear **title** that says what it shows: "Sales by product, January 2027 (KES)"
- **Labelled axes** with units
- **Sorted bars** (largest to smallest) when comparing categories, so the ranking is obvious

**Avoid:** 3D charts, too many colours, and charts that try to answer five questions at once.
:::

:::tip
Before making a chart, write the question it answers in one sentence. If you can't, you don't need a chart yet.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "A learner chose these charts. Which choices are wrong, and what's better?"
start:
  assistant_name: "Jua Practice AI"
  ai_answer: "1) Maize price over 12 months: pie chart. 2) Sales by 5 products: column chart. 3) Cash vs M-Pesa share: line chart. 4) Marks of 30 students by name: 3D pie chart."
  known_issues: ["Prices over months should be a line chart, not a pie.", "Cash vs M-Pesa share fits a pie or stacked bar, not a line chart.", "30 students can't be shown in a pie; use a sorted bar chart, and avoid 3D."]
tasks:
  - id: "wrong"
    text: "Find the 3 wrong choices."
    check: "issue_found>=3"
  - id: "fix"
    text: "Write the correct chart for each."
    check: "answer_given"
:::

:::quiz
- q: "Which chart is best for maize prices over 12 months?"
  options: ["Line chart", "Pie chart", "No chart"]
  answer: "Line chart"
  why: "Line charts show change over time."
- q: "When can a pie chart work?"
  options: ["Parts of a whole with 2–4 parts", "Comparing 20 products", "Showing change over time"]
  answer: "Parts of a whole with 2–4 parts"
  why: "More parts become unreadable."
- q: "What should every chart have?"
  options: ["A clear title and labelled axes", "3D effects", "As many colours as possible"]
  answer: "A clear title and labelled axes"
  why: "Clarity first."
:::

:::tutor
Encourage learners to say the question first. Column/bar for comparison, line for time, pie only for a few parts.
:::

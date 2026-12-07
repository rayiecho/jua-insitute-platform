---
id: "gws-w10-l30"
course: "google-workspace"
week: 10
order: 30
title: "Telling the story with data"
goal: "You will put a chart into a Google Doc and write three clear sentences that explain what the numbers mean."
duration_min: 15
status: "draft"
glossary:
  - en: "story"
    sw: "hadithi"
  - en: "finding"
    sw: "matokeo"
  - en: "action"
    sw: "hatua"
  - en: "report"
    sw: "ripoti"
---

:::video
script: video-script.md
:::

:::text
Numbers become useful when you explain them. A short **data story** has a chart and **three sentences**:

1. **What happened:** "Sugar sold the most: KSh 13,500 in three months."
2. **Why it matters:** "Sugar sales grew every month, from 3,600 in October to 5,400 in December."
3. **What to do:** "Buy more sugar before the holidays, and don't run out."

**To put a chart in a Doc:** in Docs, **Insert** → **Chart** → **From Sheets** → choose the spreadsheet → choose the chart → **Import**.
:::

:::tip
Use real numbers in your sentences. "Sugar grew by KSh 1,800" is stronger than "sugar grew a lot".
:::

:::try
type: docs-sim
mode: "data-story"
instructions: "Write a one-page sales report for the duka owner (example data)."
start:
  document: "Duka sales report"
  spreadsheet: "Duka sales Oct to Dec"
  pivot:
    Sugar: 13500
    Maize flour: 12200
    Soap: 4410
tasks:
  - id: "chart"
    text: "In the spreadsheet, make a column chart of the item totals."
    uses: "sheets-sim"
    check: "chart_exists:column"
  - id: "import"
    text: "In the Doc, insert the chart: Insert, Chart, From Sheets."
    check: "doc_contains_chart"
  - id: "sentences"
    text: "Under the chart, write 3 sentences: what happened, why it matters, what to do."
    check: "sentence_count>=3"
  - id: "number"
    text: "Use at least one real number from the data in your sentences."
    check: "contains_number"
:::

:::quiz
- q: "What are the three parts of a short data story?"
  options: ["What happened, why it matters, what to do", "Hello, goodbye, thank you", "Title, page number, date"]
  answer: "What happened, why it matters, what to do"
  why: "These three sentences turn numbers into decisions."
- q: "How do you put a Sheets chart into a Doc?"
  options: ["Insert, Chart, From Sheets", "File, Download", "Format, Number"]
  answer: "Insert, Chart, From Sheets"
  why: "Docs can import charts from your spreadsheets."
- q: "Which sentence is strongest?"
  options: ["Sugar sales grew by KSh 1,800 from October to December.", "Sugar did well.", "Numbers are nice."]
  answer: "Sugar sales grew by KSh 1,800 from October to December."
  why: "Real numbers make your point clear and believable."
- q: "Which sentence tells a clear data story?"
  options: ["Sugar sales grew from 3,600 to 5,400 in three months", "Things happened", "Numbers are nice"]
  answer: "Sugar sales grew from 3,600 to 5,400 in three months"
  why: "Specific numbers make it strong."
- q: "What should a data story end with?"
  options: ["What to do next", "A random picture", "Your password"]
  answer: "What to do next"
  why: "e.g. order more sugar before the holidays."
- q: "Why put a chart in your report?"
  options: ["People see the pattern quickly", "It makes the file bigger", "It hides the numbers"]
  answer: "People see the pattern quickly"
  why: "A chart shows the story at a glance."
:::

:::tutor
Check the maths with the learner: 5,400 minus 3,600 is 1,800.
Learners often describe the chart ("the blue bar is tall") instead of the meaning. Ask: "So what should the owner do?"
Data is an example.
:::

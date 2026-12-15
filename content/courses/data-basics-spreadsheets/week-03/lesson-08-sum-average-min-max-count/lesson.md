---
id: "da1-w03-l08"
course: "data-basics-spreadsheets"
week: 3
order: 8
title: "SUM, AVERAGE, MIN, MAX and COUNT"
goal: "You will use the five most useful functions to summarise a whole column of data."
duration_min: 15
status: "draft"
glossary:
  - en: "function"
    sw: "kazi / fomula maalum"
  - en: "total"
    sw: "jumla"
  - en: "average"
    sw: "wastani"
  - en: "minimum"
    sw: "kiwango cha chini"
  - en: "maximum"
    sw: "kiwango cha juu"
---

:::video
script: video-script.md
:::

:::text
A **function** is a ready-made formula. You give it a **range** of cells, like **E2:E41** (from E2 down to E41).

| Function | What it does | Example |
|---|---|---|
| **SUM** | Adds up | =SUM(E2:E41) → total sales |
| **AVERAGE** | Finds the mean | =AVERAGE(E2:E41) → average sale |
| **MIN** | Smallest value | =MIN(E2:E41) |
| **MAX** | Largest value | =MAX(E2:E41) |
| **COUNT** | Counts cells with numbers | =COUNT(E2:E41) → number of sales |

**Average** means: total ÷ number of values. If 3 sales were 100, 200 and 300, the average is 600 ÷ 3 = **200**.
:::

:::illustration
src: images/summary-functions.webp
alt: "Five gold tags labelled with simple icons summarising a long column of numbers"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A long column of numbers on a phone screen flowing into five glowing gold summary boxes with simple icons (a plus sign, a balance, a down arrow, an up arrow, a counter), a young woman pointing at them, clean illustration style."
:::

:::text
**Put summaries in a clear place**, for example below the table or in a separate "Summary" tab, with labels:

| Label | Formula |
|---|---|
| Total sales (KES) | =SUM(E2:E41) |
| Number of sales | =COUNT(E2:E41) |
| Average sale (KES) | =AVERAGE(E2:E41) |

**Tip on ranges:** you can write **E:E** to mean the whole column E. Be careful not to include your summary cells inside the range you're adding, or you'll count them twice.
:::

:::tip
Tap a column of numbers in Google Sheets: the app often shows the sum at the bottom of the screen automatically. It's a quick check.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Summarise Mama Akinyi's January sales."
tasks:
  - id: "sum"
    text: "Total sales: use SUM on Amount (KES)."
    check: "formula_used:SUM;answer_equals:10840"
  - id: "count"
    text: "Number of sales: use COUNT."
    check: "formula_used:COUNT;answer_equals:40"
  - id: "avg"
    text: "Average sale: use AVERAGE."
    check: "formula_used:AVERAGE;answer_equals:271"
  - id: "max"
    text: "Biggest sale: use MAX."
    check: "formula_used:MAX;answer_equals:600"
:::

:::quiz
- q: "What does =SUM(E2:E41) do?"
  options: ["Adds all values from E2 to E41", "Counts cells", "Finds the biggest value"]
  answer: "Adds all values from E2 to E41"
  why: "SUM adds up a range."
- q: "Three sales were 100, 200 and 300. What's the average?"
  options: ["200", "600", "300"]
  answer: "200"
  why: "600 ÷ 3 = 200."
- q: "Which function finds the smallest value?"
  options: ["MIN", "MAX", "COUNT"]
  answer: "MIN"
  why: "MIN is the minimum."
:::

:::tutor
From shop_sales.csv: total 10,840; count 40; average 271; max 600; min 50.
:::

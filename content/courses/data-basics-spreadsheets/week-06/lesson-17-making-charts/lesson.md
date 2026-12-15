---
id: "da1-w06-l17"
course: "data-basics-spreadsheets"
week: 6
order: 17
title: "Making charts in Google Sheets"
goal: "You will create, edit and share a clear chart on your phone."
duration_min: 15
status: "draft"
glossary:
  - en: "insert"
    sw: "kuingiza"
  - en: "title"
    sw: "kichwa"
  - en: "legend"
    sw: "ufunguo wa chati"
  - en: "edit"
    sw: "kuhariri"
  - en: "share"
    sw: "kushiriki"
---

:::video
script: video-script.md
:::

:::text
**Making a chart (phone):**
1. Select the data, including headers (e.g. your product summary table from Lesson 14).
2. Tap **+ (Insert) → Chart**.
3. Google Sheets suggests a chart. Tap **Edit chart** to change the **type**, **title** and **labels**.
4. Tap ✓ to finish.

**Make it clear:**
- Title: "Sales by product, January 2027 (KES)"
- **Sort the data** first (largest to smallest) so the columns are in order
- Remove the legend if there's only one series
- Use **one colour** for all columns, or highlight just the most important one
:::

:::illustration
src: images/making-chart.webp
alt: "A young man creating a column chart from a small summary table on his phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting at a wooden desk at home, his phone showing a small table and a neat gold column chart below it (no readable text), a notebook with sketched bars beside him."
:::

:::text
**Sharing a chart:**
- **Download** it as an image (on a computer: chart menu → Download → PNG), or take a screenshot on your phone.
- Share it on WhatsApp with **one sentence that explains it**: "Tea brings in the most money (KES 3,090 in January), almost 29% of all sales."

**A chart without a sentence is a puzzle.** Always tell people what to notice.
:::

:::tip
Make your chart from a small summary table (5 rows), not from the full 40-row data. It's clearer and easier to control.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Make a chart of sales by product for Mama Akinyi."
tasks:
  - id: "summary"
    text: "Make sure you have a product summary table (from Lesson 14), sorted largest to smallest."
    check: "summary_table_sorted:desc"
  - id: "chart"
    text: "Insert a column chart from the summary table."
    check: "chart_created:column"
  - id: "title"
    text: "Give it a clear title with the month and units."
    check: "chart_title_contains:KES"
  - id: "sentence"
    text: "Write one sentence explaining what the chart shows."
    check: "answer_given"
:::

:::quiz
- q: "What should you select before inserting a chart?"
  options: ["The data, including headers", "One empty cell", "The whole phone screen"]
  answer: "The data, including headers"
  why: "Headers become labels."
- q: "Why sort data before making a column chart?"
  options: ["So columns appear in order and the ranking is clear", "Charts can't be made otherwise", "To hide data"]
  answer: "So columns appear in order and the ranking is clear"
  why: "Sorted is easier to read."
- q: "What should you share with a chart?"
  options: ["One sentence saying what to notice", "Nothing", "The full raw data only"]
  answer: "One sentence saying what to notice"
  why: "A chart without a sentence is a puzzle."
:::

:::tutor
Tea: 3,090 of 10,840 ≈ 28.5%. Chart menus differ across devices; the browser version has the most options.
:::

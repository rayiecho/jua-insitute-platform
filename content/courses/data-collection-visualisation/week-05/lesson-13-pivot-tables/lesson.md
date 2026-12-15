---
id: "da2-w05-l13"
course: "data-collection-visualisation"
week: 5
order: 13
title: "Pivot tables: summaries in seconds"
goal: "You will build pivot tables to count and average survey answers by group."
duration_min: 15
status: "draft"
glossary:
  - en: "pivot table"
    sw: "jedwali egemeo"
  - en: "rows"
    sw: "safu mlalo"
  - en: "values"
    sw: "thamani"
  - en: "summarise"
    sw: "kufupisha"
  - en: "group"
    sw: "kundi"
---

:::video
script: video-script.md
:::

:::text
In Level 1 you built summary tables with COUNTIF and SUMIF. A **pivot table** builds them **automatically**, in seconds.

**Create one (Insert → Pivot table):**
1. Select your data (with headers).
2. Choose **Rows**: the groups you want (e.g. Village).
3. Choose **Values**: what to calculate (e.g. COUNTA of Respondent = number of people; AVERAGE of Weekly data spend).
4. Optional **Columns**: a second grouping (e.g. Would join course: Yes / Maybe / No).
5. Optional **Filters**: e.g. only people with a smartphone.

**Example result:**

| Village | Yes | Maybe | No | Total |
|---|---|---|---|---|
| Nyang'oma | 11 | … | … | 14 |
| Koru | 4 | … | … | 11 |
:::

:::illustration
src: images/pivot.webp
alt: "A big messy pile of survey answer cards being sorted into a neat small grid"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. An illustration of a pile of small paper answer cards on the left being sorted by a smiling young analyst into a neat small grid of boxes on the right with counts shown as dots (no readable text), warm gold and amber colours."
:::

:::text
**Show percentages:** in Values, choose "Show as → % of row" to see what **share** of each village would join.

**Pivot tables are perfect for survey questions** like:
- How many people in each village, by gender?
- Average weekly data spend for smartphone owners vs non-owners?
- Main phone use for each age group?

**They update** when you refresh or add data, so they work well with ongoing surveys.
:::

:::tip
If your pivot table shows 'mpesa' and 'M-Pesa' as separate rows, your data needs cleaning first. Pivot tables reveal messy spellings fast.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "Analyse the youth survey (fictional) with pivot tables."
tasks:
  - id: "join"
    text: "Make a pivot table: Rows = Would join digital skills course, Values = count. How many said Yes?"
    check: "pivot_created:rows=Would join digital skills course;answer_equals:22"
  - id: "village"
    text: "Add Village as rows and Would join as columns. How many in Nyang'oma said Yes?"
    check: "pivot_created:rows=Village,cols=Would join digital skills course;answer_equals:11"
  - id: "spend"
    text: "Make a pivot: Rows = Has smartphone, Values = AVERAGE of Weekly data spend. What's the average for smartphone owners? (1 decimal)"
    check: "pivot_created:rows=Has smartphone;answer_equals:151.8"
:::

:::quiz
- q: "What does a pivot table do?"
  options: ["Summarises data by group automatically", "Deletes rows", "Draws a map"]
  answer: "Summarises data by group automatically"
  why: "Counts, sums and averages by group."
- q: "In a pivot table, what goes in 'Rows'?"
  options: ["The groups you want to compare", "Your password", "The chart title"]
  answer: "The groups you want to compare"
  why: "e.g. Village."
- q: "Your pivot shows 'Koru' and 'koru' separately. Why?"
  options: ["The data needs cleaning", "Pivot tables are broken", "There are two villages"]
  answer: "The data needs cleaning"
  why: "Fix spellings first."
:::

:::tutor
From youth_survey_responses.csv (fictional): Would join Yes 22, Maybe 7, No 11; Nyang'oma Yes 11 of 14; average weekly data spend 151.8 KES for smartphone owners vs 20.8 for non-owners.
:::

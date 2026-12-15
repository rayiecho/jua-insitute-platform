---
id: "da1-w04-l10"
course: "data-basics-spreadsheets"
week: 4
order: 10
title: "Spotting messy data"
goal: "You will find the most common problems in messy data before you analyse it."
duration_min: 15
status: "draft"
glossary:
  - en: "messy"
    sw: "chafu / isiyopangika"
  - en: "duplicate"
    sw: "nakala / marudio"
  - en: "typo"
    sw: "kosa la kuandika"
  - en: "missing"
    sw: "inayokosekana"
  - en: "check"
    sw: "kukagua"
---

:::video
script: video-script.md
:::

:::text
Real data is almost always messy. If you analyse messy data, you get **wrong answers** that look right. Data professionals spend a large part of their time **cleaning**.

**The common problems:**
1. **Different spellings** of the same thing: "Chapati", "chapati ", "CHAPATI"
2. **Extra spaces** before or after words (invisible, but they break counting)
3. **Numbers stored as text**: "200/=", "KES 200"
4. **Mixed date formats**: 2027-01-09 and 09/01/2027 in the same column
5. **Duplicates**: the same sale entered twice
6. **Missing values**: empty cells where there should be data
7. **Impossible values**: a quantity of -5, or a price of 100,000 for a mandazi
:::

:::illustration
src: images/messy-data.webp
alt: "A magnifying glass over a messy table, highlighting duplicates and odd spellings in amber"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. An illustration of a large magnifying glass held over a table of data, a few cells glowing amber (showing duplicated rows and oddly written words as shapes, no readable text), a young woman detective-style holding the glass with a smile."
:::

:::text
**How to spot them quickly:**
- **Sort** each text column: odd spellings and spaces appear next to each other.
- **Filter** a column and look at the list of values: "M-Pesa" and "mpesa" both appear.
- **Sort numbers**: impossible values jump to the top or bottom.
- **Check counts**: if you expect 20 sales but there are 22 rows, look for duplicates.
- Numbers stored as text often sit on the **left side** of the cell; real numbers sit on the right.

**Don't fix by guessing.** If something is unclear (is it a real second sale, or a duplicate?), ask the person who collected the data.
:::

:::warning
Never change data just to make results look better. Cleaning fixes errors; it doesn't change the truth.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales_messy.csv"
instructions: "This is a messy copy of Mama Akinyi's first sales. Be a data detective."
tasks:
  - id: "spell"
    text: "Filter the Product column. Which two different spellings of Chapati can you find? (Write both.)"
    check: "answer_contains:CHAPATI"
  - id: "text"
    text: "Find the Amount that is stored as text. What does it look like?"
    check: "answer_contains:/="
  - id: "dups"
    text: "How many duplicate rows are there?"
    check: "answer_equals:2"
  - id: "missing"
    text: "Which column has a missing value?"
    check: "answer_equals:Quantity"
:::

:::quiz
- q: "Why is messy data dangerous?"
  options: ["It gives wrong answers that look right", "It uses too much data bundle", "It can't be opened"]
  answer: "It gives wrong answers that look right"
  why: "Always clean before analysing."
- q: "What's a quick way to find different spellings?"
  options: ["Sort or filter the column and look at the values", "Delete the column", "Count the columns"]
  answer: "Sort or filter the column and look at the values"
  why: "Odd spellings show up together."
- q: "You're not sure if a row is a duplicate or a real second sale. What do you do?"
  options: ["Ask the person who collected the data", "Delete it", "Change the amount"]
  answer: "Ask the person who collected the data"
  why: "Don't guess."
:::

:::tutor
shop_sales_messy.csv contains: two wrong spellings of Chapati ('Chapati ' with a trailing space, and 'CHAPATI'), ' mandazi' with a leading space and lower case, one Amount with '/=', one date in dd/mm/yyyy, 'mpesa', 2 duplicate rows, and one empty Quantity.
:::

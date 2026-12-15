---
id: "da1-w04-l11"
course: "data-basics-spreadsheets"
week: 4
order: 11
title: "Cleaning tools: TRIM, find and replace, remove duplicates"
goal: "You will clean messy data using TRIM, PROPER, find and replace, and remove duplicates."
duration_min: 15
status: "draft"
glossary:
  - en: "clean"
    sw: "kusafisha"
  - en: "replace"
    sw: "kubadilisha"
  - en: "remove"
    sw: "kuondoa"
  - en: "space"
    sw: "nafasi"
  - en: "backup"
    sw: "nakala ya akiba"
---

:::video
script: video-script.md
:::

:::text
**Before cleaning: make a copy.** Duplicate the tab (or the file) so you always have the original.

**1. Remove extra spaces: TRIM**
> =TRIM(B2) turns " mandazi" into "mandazi"

**2. Fix capital letters: PROPER, UPPER, LOWER**
> =PROPER(TRIM(B2)) turns " mandazi" into "Mandazi" and "CHAPATI" into "Chapati"

Write the formula in a new column, copy it down, then **copy and Paste special → values only** back over the original column, and delete the helper column.

**3. Find and replace** (Edit → Find and replace)
- Replace "mpesa" with "M-Pesa"
- Replace "/=" with nothing, so "200/=" becomes 200
:::

:::illustration
src: images/cleaning-tools.webp
alt: "A young man cleaning a table on his phone, with messy cells turning neat and gold"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting at a table with a phone showing a table where messy amber cells are turning neat and gold with a sparkle effect (no readable text), a cup of tea beside him."
:::

:::text
**4. Remove duplicates** (Data → Data cleanup → Remove duplicates)
- Select the whole table, choose which columns must match, and remove.
- Check the message: "2 duplicate rows removed".

**5. Fix dates:** retype the odd one in the same format, or use a consistent date format for the column.

**6. Missing values:** don't invent a number. Find the real value (ask), or leave it blank and **note it**.

**Keep a cleaning log**: a few lines on what you changed. It's professional, and it lets others trust your work.
:::

:::tip
Clean in this order: spaces → spellings and capitals → numbers → dates → duplicates. Duplicates are easier to find once spellings match.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales_messy.csv"
instructions: "Clean Mama Akinyi's messy sales data."
tasks:
  - id: "copy"
    text: "Duplicate the sheet tab as a backup."
    check: "tab_duplicated"
  - id: "trim"
    text: "Use TRIM and PROPER so every product is spelled one way."
    check: "column_values_in:Product=Mandazi|Chapati|Tea|Samosa|Juice"
  - id: "replace"
    text: "Use Find and replace to fix 'mpesa' and remove '/='."
    check: "column_values_in:Payment=Cash|M-Pesa;column_numeric:Amount (KES)"
  - id: "dups"
    text: "Remove duplicates. How many rows were removed?"
    check: "duplicates_removed:2;answer_equals:2"
  - id: "log"
    text: "Write a 3-line cleaning log in the notes box."
    check: "notes_written"
:::

:::quiz
- q: "What does TRIM do?"
  options: ["Removes extra spaces", "Deletes the column", "Adds up numbers"]
  answer: "Removes extra spaces"
  why: "Invisible spaces break counting."
- q: "What should you do before cleaning?"
  options: ["Make a backup copy", "Delete the original", "Share it publicly"]
  answer: "Make a backup copy"
  why: "Always keep the original."
- q: "A quantity is missing. What should you do?"
  options: ["Find the real value or leave it blank and note it", "Type any number", "Delete the whole sheet"]
  answer: "Find the real value or leave it blank and note it"
  why: "Never invent data."
:::

:::tutor
Menu paths can differ between the phone app and browser; Remove duplicates is easiest in the browser version. Help learners find an alternative (sort and delete exact repeats carefully) if their app lacks it.
:::

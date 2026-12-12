---
id: "gws-w04-m1"
course: "google-workspace"
week: 4
order: 11
title: "Money that looks right, and quick formulas"
goal: "You will format money correctly and use fill down, AVERAGE, MIN and MAX to understand your numbers."
duration_min: 25
status: "draft"
glossary:
  - en: "format"
    sw: "mpangilio"
  - en: "currency"
    sw: "sarafu"
  - en: "freeze"
    sw: "gandisha"
  - en: "width"
    sw: "upana"
  - en: "contribution"
    sw: "mchango"
  - en: "average"
    sw: "wastani"
  - en: "highest"
    sw: "juu zaidi"
  - en: "lowest"
    sw: "chini zaidi"
  - en: "marks"
    sw: "alama"
  - en: "fill down"
    sw: "jaza chini"
---

:::video
script: video-script.md
:::

:::text
**Part 1: Money that looks right**
:::

:::text
Numbers are easier to trust when they **look right**. Compare **1000** with **KSh 1,000.00**.

| To... | Do this |
|---|---|
| Show KSh | Select the cells → **Format** → **Number** → **Custom currency** → choose **Kenyan Shilling** |
| Bold headers | Select row 1 → **B** |
| Fit a column | **Double-click** the line between two column letters, for example between A and B |
| Freeze the top row | **View** → **Freeze** → **1 row**. The headers stay visible when you scroll down |
:::

:::illustration
src: images/chama-treasurer.webp
alt: "A chama treasurer at the hub entering contributions into a spreadsheet"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A confident young woman, the chama treasurer, at a village hub computer entering numbers from a small notebook, two group members looking on approvingly."
:::

:::tip
Freeze the top row in every long list. You will always know which column is which.
:::

:::try
type: sheets-sim
instructions: "Make the chama contributions sheet easy to read (example data)."
start:
  title: "Chama contributions"
  rows:
    - ["Member", "January", "February", "March"]
    - ["Achieng Otieno", 1000, 1000, 1000]
    - ["Mary Akinyi", 1000, 500, 1000]
    - ["Halima Said", 1000, 1000, 0]
    - ["Grace Wanjiru", 1200, 1000, 1000]
    - ["Esther Chebet", 1000, 1000, 1000]
tasks:
  - id: "kes"
    text: "Format B2 to D6 as Kenyan Shillings."
    check: "number_format:B2:D6=KES"
  - id: "bold"
    text: "Make row 1 bold."
    check: "bold_row:1"
  - id: "width"
    text: "Fit column A so every name shows in full."
    check: "column_fits:A"
  - id: "freeze"
    text: "Freeze the top row."
    check: "frozen_rows:1"
:::

:::text
**Part 2: Fill down, AVERAGE, MIN and MAX**
:::

:::text
**Fill down** copies a formula to the rows below, and changes the row numbers for you.

1. Click the cell with the formula, for example **E2**.
2. Find the **small blue square** at the bottom right of the cell. This is the **fill handle**.
3. **Drag** it down to **E6**. Each row now has its own answer.

**Three useful functions:**

- **=AVERAGE(B2:D2)**: the average of the cells
- **=MAX(E2:E6)**: the highest number
- **=MIN(E2:E6)**: the lowest number
:::

:::illustration
src: images/teacher-marks.webp
alt: "A teacher at a rural school entering marks on a laptop"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly teacher in a rural primary school classroom entering marks on a laptop at her desk, pupils' exercise books stacked beside her, a chalkboard behind."
:::

:::tip
Double-clicking the fill handle fills down by itself, all the way to the end of your list.
:::

:::try
type: sheets-sim
instructions: "Work out the end-of-term results for five pupils (example marks)."
start:
  title: "Term 3 marks"
  rows:
    - ["Pupil", "Maths", "English", "Science", "Average"]
    - ["Atieno", 72, 66, 81, ""]
    - ["Brian", 58, 70, 61, ""]
    - ["Cherono", 85, 90, 80, ""]
    - ["Daudi", 40, 55, 46, ""]
    - ["Esther", 66, 60, 72, ""]
    - ["", "", "", "", ""]
    - ["Highest average", "", "", "", ""]
    - ["Lowest average", "", "", "", ""]
tasks:
  - id: "avg"
    text: "In E2 type =AVERAGE(B2:D2)"
    check: "cell_equals:E2=73"
  - id: "fill"
    text: "Drag the fill handle from E2 down to E6."
    check: "cell_equals:E6=66"
  - id: "max"
    text: "In B8 find the highest average with =MAX(E2:E6)"
    check: "cell_equals:B8=85"
  - id: "min"
    text: "In B9 find the lowest average with =MIN(E2:E6)"
    check: "cell_equals:B9=47"
:::

:::quiz
- q: "How do you show numbers as Kenyan shillings?"
  options: ["Format, Number, Custom currency, Kenyan Shilling", "Type KSh in every cell by hand", "Insert, Table"]
  answer: "Format, Number, Custom currency, Kenyan Shilling"
  why: "Formatting changes how numbers look, not their value."
- q: "What does freezing the top row do?"
  options: ["Keeps the headers visible when you scroll", "Stops anyone editing", "Deletes row 1"]
  answer: "Keeps the headers visible when you scroll"
  why: "Frozen rows stay at the top."
- q: "What does the fill handle do?"
  options: ["Copies a formula down to the rows below", "Deletes a column", "Prints the sheet"]
  answer: "Copies a formula down to the rows below"
  why: "Drag the small square to fill the rows below."
- q: "Which formula finds the highest number in E2 to E6?"
  options: ["=MAX(E2:E6)", "=MIN(E2:E6)", "=SUM(E2:E6)"]
  answer: "=MAX(E2:E6)"
  why: "MAX gives the highest; MIN gives the lowest."
:::

:::tutor
Learners sometimes type "KSh 1,000" as text, which breaks formulas. Show that formatting keeps the number a number.
If Kenyan Shilling is hard to find, type "Kenyan" in the currency search box.
All names and amounts are examples.

The fill handle is tiny; learners often drag the whole cell instead. Zoom in if needed.
After filling, click E4 and show the formula changed to =AVERAGE(B4:D4): Sheets changes the row number by itself.
Pupils' names and marks are examples. Remind teachers to keep real pupils' marks private.
:::

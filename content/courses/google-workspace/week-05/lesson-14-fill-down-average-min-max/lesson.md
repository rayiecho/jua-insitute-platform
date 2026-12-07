---
id: "gws-w05-l14"
course: "google-workspace"
week: 5
order: 14
title: "Fill down, AVERAGE, MIN and MAX"
goal: "You will copy a formula down with the fill handle and find the average, highest and lowest marks."
duration_min: 15
status: "draft"
glossary:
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
- q: "What does the fill handle do?"
  options: ["Copies a formula down to the rows below", "Deletes a column", "Prints the sheet"]
  answer: "Copies a formula down to the rows below"
  why: "Drag the small square to fill the rows below."
- q: "Which formula finds the highest number in E2 to E6?"
  options: ["=MAX(E2:E6)", "=MIN(E2:E6)", "=SUM(E2:E6)"]
  answer: "=MAX(E2:E6)"
  why: "MAX gives the highest; MIN gives the lowest."
- q: "Atieno scored 72, 66 and 81. What does =AVERAGE give?"
  options: ["73", "219", "81"]
  answer: "73"
  why: "72 + 66 + 81 = 219, and 219 divided by 3 is 73."
- q: "Which formula finds the lowest number in E2 to E6?"
  options: ["=MIN(E2:E6)", "=MAX(E2:E6)", "=LOW(E2:E6)"]
  answer: "=MIN(E2:E6)"
  why: "MIN lowest, MAX highest."
- q: "Which formula finds the average of B2 to B9?"
  options: ["=AVERAGE(B2:B9)", "=SUM(B2:B9)", "=MID(B2:B9)"]
  answer: "=AVERAGE(B2:B9)"
  why: "Average adds and divides by how many."
- q: "What is the small square at the corner of a selected cell?"
  options: ["The fill handle", "The delete button", "A chart"]
  answer: "The fill handle"
  why: "Drag it to copy a formula down."
:::

:::tutor
The fill handle is tiny; learners often drag the whole cell instead. Zoom in if needed.
After filling, click E4 and show the formula changed to =AVERAGE(B4:D4): Sheets changes the row number by itself.
Pupils' names and marks are examples. Remind teachers to keep real pupils' marks private.
:::

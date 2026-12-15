---
id: "da1-w01-l02"
course: "data-basics-spreadsheets"
week: 1
order: 2
title: "Meet Google Sheets on your phone"
goal: "You will open Google Sheets, find your way around cells, rows and columns, and enter and edit data."
duration_min: 15
status: "draft"
glossary:
  - en: "spreadsheet"
    sw: "jedwali la hesabu"
  - en: "cell"
    sw: "kisanduku"
  - en: "row"
    sw: "safu mlalo"
  - en: "column"
    sw: "safu wima"
  - en: "tab"
    sw: "kichupo"
---

:::video
script: video-script.md
:::

:::text
A **spreadsheet** is a digital table that can also calculate. **Google Sheets** is free, works on phones and computers, and saves automatically to Google Drive.

**Get started:**
1. Install the **Google Sheets** app (or open sheets.google.com in your browser).
2. Sign in with your Google account (from the Google Workspace programme).
3. Tap **+** to create a new spreadsheet, or open one shared with you.

**The parts of a sheet:**
- **Columns** have letters: A, B, C…
- **Rows** have numbers: 1, 2, 3…
- A **cell** is where a row and column meet. Its name is its **address**: column letter + row number, like **B4**.
- **Tabs** at the bottom hold different sheets in the same file.
:::

:::illustration
src: images/sheets-on-phone.webp
alt: "A young man tapping a cell in a spreadsheet on his phone, with the grid of rows and columns visible"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting on a bench under a tree holding a smartphone showing a simple spreadsheet grid with lettered columns and numbered rows (no readable data), one cell highlighted in gold, relaxed and curious."
:::

:::text
**Entering and editing data on a phone:**
- **Tap a cell** to select it; **double-tap** (or tap the edit bar) to type.
- Tap the **✓ tick** or press Enter to save the cell.
- To change a cell, select it and type again.
- **Undo** (the curved arrow) fixes mistakes.

**Moving around:** swipe to scroll, pinch to zoom. Turn your phone sideways (landscape) to see more columns.

**Saving:** Google Sheets saves automatically. Give your file a clear name like "Akinyi Shop Sales Jan 2027".
:::

:::tip
Turn on offline mode in the Google Sheets app settings, so you can keep working when your data bundle runs out.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Practise finding and editing cells in Mama Akinyi's data."
tasks:
  - id: "addr"
    text: "What is in cell B2?"
    check: "answer_equals:Mandazi"
  - id: "addr2"
    text: "What is in cell E2?"
    check: "answer_equals:190"
  - id: "edit"
    text: "Type your name in cell H1."
    check: "cell_not_empty:H1"
  - id: "undo"
    text: "Undo your last change."
    check: "undo_used"
:::

:::quiz
- q: "What is the address of the cell in column C, row 5?"
  options: ["C5", "5C", "R5C"]
  answer: "C5"
  why: "Column letter, then row number."
- q: "What do columns use to identify themselves?"
  options: ["Letters", "Numbers", "Colours"]
  answer: "Letters"
  why: "Columns are A, B, C…; rows are 1, 2, 3…"
- q: "How does Google Sheets save your work?"
  options: ["Automatically", "Only when you print", "It never saves"]
  answer: "Automatically"
  why: "It saves to Google Drive as you work."
:::

:::tutor
App buttons differ slightly between Android, iPhone and browser; describe actions generally if a learner can't find a button.
:::

---
id: "da1-w01-l03"
course: "data-basics-spreadsheets"
week: 1
order: 3
title: "Entering data neatly"
goal: "You will set up a clean table with clear headers, one record per row and consistent formats."
duration_min: 15
status: "draft"
glossary:
  - en: "consistent"
    sw: "thabiti / sawa"
  - en: "format"
    sw: "muundo"
  - en: "header"
    sw: "kichwa cha safu"
  - en: "blank"
    sw: "tupu"
  - en: "mistake"
    sw: "kosa"
---

:::video
script: video-script.md
:::

:::text
Messy data gives wrong answers. Clean data from the start saves hours later.

**Six rules for neat data:**
1. **One header row** at the top, with clear names: "Amount (KES)", not just "Money".
2. **One record per row**: one sale per row, not three sales squeezed into one.
3. **One type of information per column**: don't mix quantity and product in one cell ("10 mandazi").
4. **Consistent spelling**: always "M-Pesa", not sometimes "mpesa" and "MPESA".
5. **Consistent dates**: pick one format and keep it.
6. **No empty rows** in the middle of your table, and no totals mixed into the data rows.
:::

:::illustration
src: images/neat-table.webp
alt: "Side by side: a messy notebook page of sales next to a neat spreadsheet table on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A wooden table with an open notebook full of scribbled, crossed-out sales notes on the left, and on the right a phone showing a tidy table with even rows and a highlighted header, natural light."
:::

:::text
**Messy vs neat:**

| Messy | Neat |
|---|---|
| "10 mandazi 100 cash" in one cell | Product: Mandazi · Quantity: 10 · Amount: 100 · Payment: Cash |
| Product: "chapati", "Chapati ", "CHAPATI" | Product: "Chapati" every time |
| Amount: "200/=" | Amount: 200 (the column header says KES) |

**Units belong in the header**, not in every cell. Write "Amount (KES)" in the header and only the number in the cells, so the spreadsheet can calculate with it.
:::

:::warning
Numbers typed with extra symbols (like 200/= or KES 200) are often treated as text, and formulas will ignore them.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: null
instructions: "Build a neat table from a shopkeeper's notes: '5 Jan: 12 chapati 240 cash. 5 Jan: 8 tea 120 mpesa. 6 Jan: 3 juice 120 M-Pesa.'"
start:
  empty_sheet: true
tasks:
  - id: "headers"
    text: "Create headers: Date, Product, Quantity, Amount (KES), Payment."
    check: "headers_equal:Date|Product|Quantity|Amount (KES)|Payment"
  - id: "rows"
    text: "Enter the 3 sales, one per row."
    check: "row_count:3"
  - id: "numbers"
    text: "Make sure Quantity and Amount contain numbers only."
    check: "column_numeric:Quantity,Amount (KES)"
  - id: "payment"
    text: "Spell M-Pesa the same way every time."
    check: "column_values_in:Payment=Cash|M-Pesa"
:::

:::quiz
- q: "Where should the unit 'KES' go?"
  options: ["In the column header", "In every cell", "Nowhere"]
  answer: "In the column header"
  why: "Cells should contain only numbers."
- q: "Which follows the rules?"
  options: ["One sale per row, one fact per column", "Three sales in one cell", "Totals mixed between data rows"]
  answer: "One sale per row, one fact per column"
  why: "Keep data tidy."
- q: "Why does consistent spelling matter?"
  options: ["Counting and filtering treat different spellings as different things", "It looks nice only", "It doesn't matter"]
  answer: "Counting and filtering treat different spellings as different things"
  why: "\"mpesa\" and \"M-Pesa\" would be counted separately."
:::

:::tutor
Relate to learners' real records (chama books, farm notes). Encourage setting up a neat table for something in their own life.
:::

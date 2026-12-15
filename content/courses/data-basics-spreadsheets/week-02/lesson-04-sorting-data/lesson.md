---
id: "da1-w02-l04"
course: "data-basics-spreadsheets"
week: 2
order: 4
title: "Sorting data"
goal: "You will sort a table by one column, from smallest to largest or A to Z, without breaking the rows."
duration_min: 15
status: "draft"
glossary:
  - en: "sort"
    sw: "kupanga"
  - en: "ascending"
    sw: "kupanda (ndogo hadi kubwa)"
  - en: "descending"
    sw: "kushuka (kubwa hadi ndogo)"
  - en: "range"
    sw: "eneo la visanduku"
  - en: "order"
    sw: "mpangilio"
---

:::video
script: video-script.md
:::

:::text
**Sorting** puts rows in order, so you can quickly see the biggest, smallest, earliest or latest.

- **Ascending (A→Z, 1→9)**: smallest or earliest first
- **Descending (Z→A, 9→1)**: biggest or latest first

**Questions sorting answers fast:**
- What were Mama Akinyi's **biggest sales**? → sort Amount, descending
- Which sales happened **first**? → sort Date, ascending
- Group all the **same products together** → sort Product, A→Z
:::

:::illustration
src: images/sorting.webp
alt: "A young woman sorting a list on her phone, with rows rearranging from largest to smallest"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a shop counter looking at her phone where table rows are visually rearranging with gold arrows from large to small (no readable text), a curious smile."
:::

:::text
**How to sort in Google Sheets (phone):**
1. Tap the **column letter** at the top to select the column.
2. Tap it again (or the ⋮ menu) and choose **Sort A–Z** or **Sort Z–A**.

**Important:** sort the **whole table**, not just one column, or the rows will break and amounts will no longer match their products. Google Sheets sorts whole rows when you sort by a column of a full table. If your table has headers, turn on **"Data has header row"** (or **freeze row 1**, next lessons) so the header stays at the top.

**Check after sorting:** does each row still make sense? (Mandazi should still cost 10 each.)
:::

:::warning
If you select only one column and sort it alone, the values move away from their rows and your data becomes wrong. Always check a few rows after sorting.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Use sorting to answer questions about Mama Akinyi's sales."
tasks:
  - id: "biggest"
    text: "Sort by Amount (KES), largest first. What is the biggest single sale amount?"
    check: "sorted_by:Amount (KES):desc;answer_equals:600"
  - id: "smallest"
    text: "Sort by Amount (KES), smallest first. What is the smallest sale?"
    check: "sorted_by:Amount (KES):asc;answer_equals:50"
  - id: "product"
    text: "Sort by Product A→Z. Which product comes first?"
    check: "sorted_by:Product:asc;answer_equals:Chapati"
  - id: "intact"
    text: "Check: do Mandazi rows still show Unit price 10? (Yes/No)"
    check: "answer_equals:Yes"
:::

:::quiz
- q: "Which order puts the biggest amounts first?"
  options: ["Descending (Z→A)", "Ascending (A→Z)", "Random"]
  answer: "Descending (Z→A)"
  why: "Descending goes from largest to smallest."
- q: "What happens if you sort only one column of a table?"
  options: ["Values move away from their rows and the data becomes wrong", "Nothing", "The sheet deletes itself"]
  answer: "Values move away from their rows and the data becomes wrong"
  why: "Always sort whole rows."
- q: "You want sales in date order, earliest first. How do you sort?"
  options: ["Date, ascending", "Date, descending", "Amount, descending"]
  answer: "Date, ascending"
  why: "Earliest first is ascending."
:::

:::tutor
The answer 600 comes from shop_sales.csv (largest Amount). If a learner's sort breaks the rows, help them undo and sort the whole range.
:::

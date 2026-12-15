---
id: "da1-w03-l09"
course: "data-basics-spreadsheets"
week: 3
order: 9
title: "Copying formulas and fixed cells ($)"
goal: "You will copy formulas down a column and use $ to keep one cell fixed."
duration_min: 15
status: "draft"
glossary:
  - en: "copy"
    sw: "kunakili"
  - en: "fill down"
    sw: "kujaza chini"
  - en: "relative"
    sw: "inayobadilika"
  - en: "absolute"
    sw: "isiyobadilika"
  - en: "rate"
    sw: "kiwango"
---

:::video
script: video-script.md
:::

:::text
You rarely write a formula once. You write it in one row and **copy it down** for all rows.

**How:** select the cell with the formula, copy it, select the cells below, and paste. (On a computer you can also drag the small square at the corner.)

**References change as they move.** If G2 has **=C2*D2** and you copy it to G3, it becomes **=C3*D3**. This is called a **relative reference**, and it's usually what you want.

**But sometimes one cell must stay fixed.** Example: Mama Akinyi wants to see new prices if she raises all prices by **10%**. She types **10%** in cell **J1**.

In H2: **=D2*(1+$J$1)**

The **$** signs lock J1. When you copy H2 down, D2 becomes D3, D4… but **$J$1 stays $J$1**. This is an **absolute reference**.
:::

:::illustration
src: images/copy-formula.webp
alt: "A formula being copied down a column, with one locked cell shown with a gold padlock"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A clean illustration of a spreadsheet column with a formula flowing down row by row, and one cell at the top marked with a small gold padlock, a young man nodding as he watches on his phone."
:::

:::text
**When to use $:**
- A **rate** used by every row: price increase, exchange rate, tax rate
- A **target** or **total** every row is compared to

**Check copied formulas:** tap a few cells lower down and make sure they point to the right rows.
:::

:::tip
Put rates and settings (like the 10%) in their own labelled cells instead of typing them inside formulas. To change the rate, you change one cell, and every row updates.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Mama Akinyi is thinking about raising prices by 10%."
tasks:
  - id: "rate"
    text: "Type 10% in J1 (and 'Price increase' in I1)."
    check: "cell_value:J1=0.1"
  - id: "formula"
    text: "In H2, calculate the new unit price using $J$1. What is it for Mandazi?"
    check: "cell_formula_uses_absolute:H2=$J$1;answer_equals:11"
  - id: "copy"
    text: "Copy H2 down to H41."
    check: "formula_filled:H2:H41"
  - id: "change"
    text: "Change J1 to 20%. What's the new Mandazi price in H2?"
    check: "answer_equals:12"
:::

:::quiz
- q: "G2 has =C2*D2. You copy it to G3. What does G3 contain?"
  options: ["=C3*D3", "=C2*D2", "=C3*D2"]
  answer: "=C3*D3"
  why: "Relative references move with the formula."
- q: "What does $J$1 mean?"
  options: ["Cell J1, locked so it doesn't change when copied", "A cell with money in it", "An error"]
  answer: "Cell J1, locked so it doesn't change when copied"
  why: "$ makes it absolute."
- q: "Why put a rate like 10% in its own cell?"
  options: ["Change it once and every row updates", "It looks nicer", "Formulas can't use percentages"]
  answer: "Change it once and every row updates"
  why: "One place for settings."
:::

:::tutor
Mandazi unit price is 10, so 10×1.1 = 11 and 10×1.2 = 12. Phone copy-paste can be fiddly; be patient and describe it step by step.
:::

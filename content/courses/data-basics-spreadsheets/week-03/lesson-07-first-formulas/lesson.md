---
id: "da1-w03-l07"
course: "data-basics-spreadsheets"
week: 3
order: 7
title: "Your first formulas"
goal: "You will write simple formulas that add, subtract, multiply and divide using cell references."
duration_min: 15
status: "draft"
glossary:
  - en: "formula"
    sw: "fomula"
  - en: "calculate"
    sw: "kukokotoa"
  - en: "multiply"
    sw: "kuzidisha"
  - en: "divide"
    sw: "kugawanya"
  - en: "reference"
    sw: "rejea"
---

:::video
script: video-script.md
:::

:::text
A **formula** tells the spreadsheet to calculate. Every formula starts with **=**.

| Formula | Meaning | Result |
|---|---|---|
| =5+3 | add | 8 |
| =10-4 | subtract | 6 |
| =6*4 | multiply (use *) | 24 |
| =20/5 | divide (use /) | 4 |

**The real power: cell references.** Instead of typing numbers, point to cells:
> In Mama Akinyi's sheet, **Amount = Quantity × Unit price**.
> In cell E2: **=C2*D2**

If the quantity in C2 changes, E2 **updates automatically**. That's why spreadsheets are better than calculators.
:::

:::illustration
src: images/first-formula.webp
alt: "A young man typing an equals sign formula into a cell on his phone, with a result appearing in gold"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man focused on his phone, the screen showing a cell with an equals sign and a glowing gold result appearing in the next cell (no readable text), a calculator pushed aside on the table, evening light."
:::

:::text
**Order of operations:** multiply and divide happen before add and subtract. Use brackets to control the order:
- =2+3*4 → 14
- =(2+3)*4 → 20

**When you tap a cell with a formula**, the cell shows the result, and the edit bar shows the formula.

**Common mistakes:**
- Forgetting the **=** at the start (it becomes text)
- Using **x** instead of ***** for multiply
- Pointing to the **wrong cell**: always check the references
:::

:::tip
Instead of typing cell names, tap the cell while writing a formula. The app inserts the reference for you, and you avoid typos.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Write formulas in Mama Akinyi's sheet."
tasks:
  - id: "check"
    text: "In G2, write a formula that multiplies Quantity (C2) by Unit price (D2). What's the result?"
    check: "cell_formula:G2=C2*D2;answer_equals:190"
  - id: "compare"
    text: "Does G2 match Amount (E2)? (Yes/No)"
    check: "answer_equals:Yes"
  - id: "change"
    text: "Change C2 to 20. What does G2 show now?"
    check: "answer_equals:200"
  - id: "undo"
    text: "Undo the change to C2."
    check: "cell_value:C2=19"
:::

:::quiz
- q: "What must every formula start with?"
  options: ["=", "+", "#"]
  answer: "="
  why: "Without =, it's just text."
- q: "Which symbol means multiply in a spreadsheet?"
  options: ["*", "x", "÷"]
  answer: "*"
  why: "Use the asterisk."
- q: "What is the result of =(2+3)*4?"
  options: ["20", "14", "9"]
  answer: "20"
  why: "Brackets are calculated first."
- q: "Why use cell references like =C2*D2?"
  options: ["The result updates automatically when the data changes", "They look nicer", "They're required for text"]
  answer: "The result updates automatically when the data changes"
  why: "That's the power of spreadsheets."
:::

:::tutor
C2 = 19 and D2 = 10 in shop_sales.csv, so C2*D2 = 190; changing C2 to 20 gives 200.
:::

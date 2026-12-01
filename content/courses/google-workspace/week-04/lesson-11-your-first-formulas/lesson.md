---
id: "gws-w04-l11"
course: "google-workspace"
week: 4
order: 11
title: "Your first formulas"
goal: "You will write formulas that multiply and add, so Sheets does the maths for you."
duration_min: 15
status: "draft"
glossary:
  - en: "formula"
    sw: "fomula"
  - en: "total"
    sw: "jumla"
  - en: "multiply"
    sw: "zidisha"
  - en: "add"
    sw: "jumlisha"
  - en: "range"
    sw: "kipindi cha visanduku"
---

:::video
script: video-script.md
:::

:::text
A **formula** tells Sheets to do maths. Every formula starts with **=**.

**Multiply:** to find the value of the sugar, type in D2: **=B2*C2** (price times quantity). The star **\*** means multiply.

**Add many cells:** to add D2 to D5, type in D6: **=SUM(D2:D5)**. The colon means "from D2 to D5".

If you change a price, the answers **change by themselves**. No more mistakes with the calculator!
:::

:::tip
Use cell names, not numbers. **=B2*C2** keeps working when the price changes; **=180*10** does not.
:::

:::try
type: sheets-sim
instructions: "Find the value of the duka stock (example data)."
start:
  title: "Duka stock"
  rows:
    - ["Item", "Price", "Qty", "Value"]
    - ["Sugar 1kg", 180, 10, ""]
    - ["Maize flour 2kg", 200, 8, ""]
    - ["Soap", 70, 24, ""]
    - ["Cooking oil 1L", 350, 6, ""]
    - ["Total", "", "", ""]
tasks:
  - id: "multiply"
    text: "In D2 type =B2*C2 and press Enter."
    check: "cell_equals:D2=1800"
  - id: "rows"
    text: "Write the same kind of formula in D3, D4 and D5."
    check: "cell_equals:D5=2100"
  - id: "sum"
    text: "In D6, add the values: =SUM(D2:D5)"
    check: "formula_contains:D6=SUM"
  - id: "total"
    text: "Check the total is 7,180."
    check: "cell_equals:D6=7180"
  - id: "change"
    text: "The sugar price goes up to 190. Change B2 and watch the total change."
    check: "cell_equals:D6=7280"
:::

:::quiz
- q: "What must every formula start with?"
  options: ["=", "+", "#"]
  answer: "="
  why: "The equals sign tells Sheets this is a formula."
- q: "Which formula adds cells D2 to D5?"
  options: ["=SUM(D2:D5)", "=D2-D5", "SUM D2 D5"]
  answer: "=SUM(D2:D5)"
  why: "SUM adds every cell in the range."
- q: "Why is =B2*C2 better than =180*10?"
  options: ["It updates when the price changes", "It looks longer", "It uses less internet"]
  answer: "It updates when the price changes"
  why: "Cell names keep your answers correct."
:::

:::tutor
Common mistakes: forgetting the =, using x instead of *, or a space inside the formula. Read the formula aloud together: "equals B2 times C2".
Check the maths aloud: 1,800 + 1,600 + 1,680 + 2,100 = 7,180. After the sugar price changes to 190, the total becomes 7,280.
:::

---
id: "gws-w10-l28"
course: "google-workspace"
week: 10
order: 28
title: "COUNTIF and SUMIF"
goal: "You will count and add only the rows that match a rule, using COUNTIF and SUMIF."
duration_min: 15
status: "draft"
glossary:
  - en: "count"
    sw: "hesabu"
  - en: "rule"
    sw: "kanuni"
  - en: "payment"
    sw: "malipo"
  - en: "member"
    sw: "mwanachama"
---

:::video
script: video-script.md
:::

:::text
Sometimes you want to count or add **only some rows**. For example: how many times did Achieng pay? How much did she pay in total?

- **=COUNTIF(B2:B9, "Achieng")** counts the cells in B2 to B9 that say **Achieng**.
- **=SUMIF(B2:B9, "Achieng", C2:C9)** adds the amounts in C2 to C9, but **only** on rows where column B says **Achieng**.

You can also count with a number rule: **=COUNTIF(C2:C9, ">=1000")** counts payments of **1,000 or more**.
:::

:::illustration
src: images/chama-ledger.webp
alt: "A chama treasurer comparing a paper ledger with a spreadsheet"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A chama treasurer at a village hub comparing an old handwritten ledger book with a spreadsheet on the screen, nodding with satisfaction, other members nearby."
:::

:::tip
Read SUMIF aloud: "look in B for Achieng, then add the matching amounts in C".
:::

:::try
type: sheets-sim
instructions: "Check each member's chama payments (example data)."
start:
  title: "Chama payments log"
  rows:
    - ["Date", "Member", "Amount (KSh)"]
    - ["2 Oct", "Achieng", 1000]
    - ["2 Oct", "Mary", 500]
    - ["6 Nov", "Achieng", 1000]
    - ["6 Nov", "Grace", 1000]
    - ["6 Nov", "Mary", 500]
    - ["6 Nov", "Halima", 1000]
    - ["4 Dec", "Achieng", 1000]
    - ["4 Dec", "Grace", 1200]
tasks:
  - id: "countif"
    text: "In F2, count Achieng's payments: =COUNTIF(B2:B9, \"Achieng\")"
    check: "cell_equals:F2=3"
  - id: "sumif"
    text: "In F3, add Achieng's total: =SUMIF(B2:B9, \"Achieng\", C2:C9)"
    check: "cell_equals:F3=3000"
  - id: "mary"
    text: "In F4, find Mary's total with SUMIF."
    check: "cell_equals:F4=1000"
  - id: "big"
    text: "In F5, count payments of 1,000 or more: =COUNTIF(C2:C9, \">=1000\")"
    check: "cell_equals:F5=6"
:::

:::quiz
- q: "What does =COUNTIF(B2:B9, \"Achieng\") do?"
  options: ["Counts the cells that say Achieng", "Adds all the money", "Deletes Achieng"]
  answer: "Counts the cells that say Achieng"
  why: "COUNTIF counts only cells that match the rule."
- q: "Which formula adds only Mary's payments?"
  options: ["=SUMIF(B2:B9, \"Mary\", C2:C9)", "=SUM(C2:C9)", "=COUNTIF(C2:C9, \"Mary\")"]
  answer: "=SUMIF(B2:B9, \"Mary\", C2:C9)"
  why: "SUMIF looks in B for Mary and adds the matching amounts in C."
- q: "Grace paid 1,000 and 1,200. What is her SUMIF total?"
  options: ["2,200", "1,200", "2"]
  answer: "2,200"
  why: "1,000 + 1,200 = 2,200."
- q: "What does COUNTIF count?"
  options: ["Cells that match a rule", "All cells", "Only empty cells"]
  answer: "Cells that match a rule"
  why: "e.g. how many times \"Achieng\" appears."
- q: "In =SUMIF(B2:B9, \"Mary\", C2:C9), which range is added up?"
  options: ["C2:C9", "B2:B9", "Mary"]
  answer: "C2:C9"
  why: "B is checked for Mary; C is added."
- q: "Which formula counts how many people paid exactly 500 in C2:C9?"
  options: ["=COUNTIF(C2:C9, 500)", "=SUM(C2:C9)", "=MAX(C2:C9)"]
  answer: "=COUNTIF(C2:C9, 500)"
  why: "COUNTIF with the value 500."
:::

:::tutor
Spelling must match exactly: "Achieng" and "achieng " (with a space) can be different. If an answer is 0, check spelling and spaces.
Connect to lesson 17: IF looks at one row; COUNTIF and SUMIF look at many rows.
Names and amounts are examples.
:::

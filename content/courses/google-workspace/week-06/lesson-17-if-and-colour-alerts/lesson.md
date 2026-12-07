---
id: "gws-w06-l17"
course: "google-workspace"
week: 6
order: 17
title: "IF and colour alerts"
goal: "You will use IF to label members Paid or Not paid, and colour the cells that need attention."
duration_min: 15
status: "draft"
glossary:
  - en: "condition"
    sw: "sharti"
  - en: "alert"
    sw: "tahadhari"
  - en: "paid"
    sw: "amelipa"
  - en: "not paid"
    sw: "hajalipa"
---

:::video
script: video-script.md
:::

:::text
**IF** lets Sheets decide for you. It asks a question, then gives one answer if yes and another if no.

**=IF(B2>=1000, "Paid", "Not paid")**

Read it like this: "If B2 is **1,000 or more**, write **Paid**. If not, write **Not paid**."

**Colour alerts (conditional formatting):** select the cells → **Format** → **Conditional formatting** → under **Format cells if** choose **Text is exactly**, type **Not paid**, and choose a **red** fill → **Done**. Now every Not paid turns red, by itself.
:::

:::tip
The words inside IF need quote marks: **"Paid"**. Numbers don't.
:::

:::warning
Chama money records are private. Share them only with the people who need them.
:::

:::try
type: sheets-sim
instructions: "Check who has paid this month's chama contribution of KSh 1,000 (example data)."
start:
  title: "Chama December"
  rows:
    - ["Member", "Paid (KSh)", "Status"]
    - ["Achieng Otieno", 1000, ""]
    - ["Mary Akinyi", 500, ""]
    - ["Grace Wanjiru", 1000, ""]
    - ["Halima Said", 0, ""]
    - ["Esther Chebet", 1200, ""]
tasks:
  - id: "if"
    text: "In C2 type =IF(B2>=1000, \"Paid\", \"Not paid\")"
    check: "formula_contains:C2=IF"
  - id: "fill"
    text: "Fill the formula down to C6."
    check: "cell_equals:C5=Not paid"
  - id: "colour"
    text: "Add conditional formatting so Not paid turns red in C2 to C6."
    check: "conditional_format:C2:C6"
  - id: "fix"
    text: "Mary pays the rest. Change B3 to 1000 and watch her status change."
    check: "cell_equals:C3=Paid"
:::

:::quiz
- q: "What does =IF(B2>=1000, \"Paid\", \"Not paid\") write when B2 is 500?"
  options: ["Not paid", "Paid", "500"]
  answer: "Not paid"
  why: "500 is less than 1,000, so the answer is the second one."
- q: "What does conditional formatting do?"
  options: ["Changes a cell's colour when a rule is true", "Deletes empty cells", "Sends an email"]
  answer: "Changes a cell's colour when a rule is true"
  why: "Colours make problems easy to spot."
- q: "In an IF formula, which need quote marks?"
  options: ["Words, like \"Paid\"", "Numbers, like 1000", "Cell names, like B2"]
  answer: "Words, like \"Paid\""
  why: "Words go inside quote marks; numbers and cell names don't."
- q: "=IF(B2>=1000, \"Paid\", \"Not paid\"). B2 is 1,200. What does it write?"
  options: ["Paid", "Not paid", "1,200"]
  answer: "Paid"
  why: "1,200 is 1,000 or more."
- q: "What does >= mean?"
  options: ["Greater than or equal to", "Less than", "Not equal"]
  answer: "Greater than or equal to"
  why: "So 1,000 counts as Paid."
- q: "Where do you set colour alerts?"
  options: ["Format → Conditional formatting", "File → Print", "Share"]
  answer: "Format → Conditional formatting"
  why: "For example, red when not paid."
:::

:::tutor
Read IF formulas aloud as a question: "Is B2 at least 1,000? Yes: Paid. No: Not paid."
Common errors: missing quote marks, using curly quotes copied from a phone, or a missing bracket.
Remind learners that real chama records are private. Names and amounts here are examples.
:::

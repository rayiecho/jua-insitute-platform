---
id: "da1-w05-l13"
course: "data-basics-spreadsheets"
week: 5
order: 13
title: "IF: let the sheet make decisions"
goal: "You will use IF to label rows automatically, such as Pass/Fail or Big sale/Small sale."
duration_min: 15
status: "draft"
glossary:
  - en: "condition"
    sw: "sharti"
  - en: "true"
    sw: "kweli"
  - en: "false"
    sw: "si kweli"
  - en: "label"
    sw: "lebo"
  - en: "greater than"
    sw: "zaidi ya"
---

:::video
script: video-script.md
:::

:::text
**IF** checks a condition and gives one answer if it's true and another if it's false.

> **=IF(condition, value if true, value if false)**

**Examples:**
- School marks: **=IF(C2>=50, "Pass", "Fail")**
- Sales: **=IF(E2>=300, "Big sale", "Small sale")**
- Payments: **=IF(F2="M-Pesa", "Digital", "Cash")**

**Comparison signs:**

| Sign | Meaning |
|---|---|
| = | equal to |
| > | greater than |
| < | less than |
| >= | greater than or equal to |
| <= | less than or equal to |
| <> | not equal to |

Text in formulas goes inside **"quotation marks"**. Numbers don't.
:::

:::illustration
src: images/if-decision.webp
alt: "A simple signpost at a fork in a path, one sign gold reading a tick and one amber reading a cross, with a student holding a report card"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. An illustrated path splitting at a wooden signpost with two arrows, one gold with a tick symbol and one amber with a cross symbol, a smiling student holding a report card standing at the fork, bright and simple."
:::

:::text
**Nested IF** (an IF inside an IF) gives more than two labels:
> =IF(C2>=70, "Excellent", IF(C2>=50, "Pass", "Needs support"))

Keep nested IFs short; more than 3 levels gets confusing.

**Why it matters:** IF turns numbers into **decisions**: which students need extra support, which customers to follow up, which products are low in stock.
:::

:::tip
Check your IF on a few rows by hand. If a mark of exactly 50 shows 'Fail', your sign should be >= not >.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "school_marks.csv"
instructions: "These are made-up Form 2 marks. Use IF to label students."
tasks:
  - id: "pass"
    text: "In F2, write an IF that shows 'Pass' if Maths (C2) is 50 or more, otherwise 'Fail'. Copy it down."
    check: "formula_used:IF;formula_filled:F2:F31"
  - id: "count"
    text: "How many students passed Maths?"
    check: "answer_equals:23"
  - id: "nested"
    text: "In G2, write a nested IF: 70+ 'Excellent', 50+ 'Pass', else 'Needs support'. Copy it down."
    check: "formula_used:IF;formula_filled:G2:G31"
:::

:::quiz
- q: "What does =IF(C2>=50,\"Pass\",\"Fail\") show for a mark of 50?"
  options: ["Pass", "Fail", "Error"]
  answer: "Pass"
  why: ">= includes 50."
- q: "Which sign means 'not equal to'?"
  options: ["<>", "=>", "!!"]
  answer: "<>"
  why: "<> means not equal."
- q: "Where does text go in a formula?"
  options: ["Inside quotation marks", "Inside brackets only", "Nowhere"]
  answer: "Inside quotation marks"
  why: "\"Pass\" not Pass."
:::

:::tutor
In school_marks.csv, 23 of 30 students have Maths >= 50. All data is fictional.
:::

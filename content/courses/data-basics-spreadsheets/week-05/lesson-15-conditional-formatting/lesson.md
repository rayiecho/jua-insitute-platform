---
id: "da1-w05-l15"
course: "data-basics-spreadsheets"
week: 5
order: 15
title: "Conditional formatting: highlight what matters"
goal: "You will make the sheet colour cells automatically, like marks below 50 or the biggest sales."
duration_min: 15
status: "draft"
glossary:
  - en: "highlight"
    sw: "kuangazia"
  - en: "rule"
    sw: "kanuni"
  - en: "colour scale"
    sw: "mpangilio wa rangi"
  - en: "automatic"
    sw: "kiotomatiki"
  - en: "attention"
    sw: "umakini"
---

:::video
script: video-script.md
:::

:::text
**Conditional formatting** colours cells **automatically** when they meet a rule. It helps important things **jump out**.

**How (Format → Conditional formatting):**
1. Select the range (e.g. Maths marks C2:C31).
2. Choose a rule: "Less than" 50.
3. Choose a style: light amber background.

Now every mark below 50 is highlighted, and if a mark changes, the colour updates by itself.

**Useful rules:**
- Marks **below 50** → amber (needs support)
- Sales **above 400** → green (great days)
- Text **is exactly "Fail"** → highlight
- **Colour scale**: low values one colour, high values another, so you see the pattern at a glance
:::

:::illustration
src: images/conditional-format.webp
alt: "A teacher looking at a phone where some marks are automatically highlighted in amber"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young teacher in a classroom after school holding a phone showing a column of numbers with a few cells softly highlighted in amber (no readable text), a stack of exercise books beside her, warm afternoon light."
:::

:::text
**Use colour with care:**
- Use **one or two rules** per table. Too many colours means nothing stands out.
- Choose colours that are easy to read, and don't rely only on colour; colour-blind readers may miss it. Add a label column (like Pass/Fail) too.
:::

:::tip
A colour scale on a monthly sales column is a fast way to spot your best and worst months.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "school_marks.csv"
instructions: "Help the class teacher spot students who need support."
tasks:
  - id: "low"
    text: "Highlight Maths marks below 50 in amber. How many cells are highlighted?"
    check: "conditional_format_added:C=lt50;answer_equals:7"
  - id: "scale"
    text: "Add a colour scale to the English column."
    check: "conditional_format_added:D=color_scale"
  - id: "who"
    text: "Which student has the highest Maths mark?"
    check: "answer_equals:Omondi"
:::

:::quiz
- q: "What does conditional formatting do?"
  options: ["Colours cells automatically when they meet a rule", "Deletes low marks", "Sorts the table"]
  answer: "Colours cells automatically when they meet a rule"
  why: "It updates by itself."
- q: "Why use only one or two rules?"
  options: ["Too many colours means nothing stands out", "Sheets only allows one", "Colours cost money"]
  answer: "Too many colours means nothing stands out"
  why: "Keep it focused."
- q: "Why also add a Pass/Fail label, not just colour?"
  options: ["Some readers can't see colour differences", "Labels are prettier", "Colour is illegal"]
  answer: "Some readers can't see colour differences"
  why: "Don't rely on colour alone."
:::

:::tutor
In school_marks.csv, 7 Maths marks are below 50 (30 − 23), and Omondi has the highest Maths mark (95). Data is fictional.
:::

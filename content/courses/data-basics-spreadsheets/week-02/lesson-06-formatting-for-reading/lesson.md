---
id: "da1-w02-l06"
course: "data-basics-spreadsheets"
week: 2
order: 6
title: "Formatting: freeze, number formats and readable tables"
goal: "You will format a table so it's easy to read: frozen headers, number and date formats, and clear styling."
duration_min: 15
status: "draft"
glossary:
  - en: "freeze"
    sw: "kugandisha"
  - en: "currency"
    sw: "sarafu"
  - en: "bold"
    sw: "herufi nzito"
  - en: "width"
    sw: "upana"
  - en: "percentage"
    sw: "asilimia"
---

:::video
script: video-script.md
:::

:::text
Good formatting doesn't change the data; it makes it **easier to read and harder to misread**.

**1. Freeze the header row.** When you scroll down 40 rows, the headers disappear. **Freeze row 1** so they always stay visible. (Select row 1 → ⋮ → Freeze.)

**2. Number formats:**
- **Numbers with thousand separators**: 10,840 instead of 10840
- **Currency**: KES 10,840 (the cell still holds the number 10840, so formulas still work)
- **Percentages**: 0.65 shows as 65%
- **Dates**: choose one clear format, like 4 Jan 2027

**3. Make headers stand out**: bold text and a light background colour.

**4. Column widths**: widen columns so nothing is cut off.
:::

:::illustration
src: images/formatted-table.webp
alt: "A clean, well-formatted table on a phone with a bold gold header and neat currency values"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A phone held in two hands showing a neat table with a bold gold header row and aligned numbers (no readable text), a small notebook and pen nearby, soft daylight."
:::

:::text
**Formatting is different from typing symbols.** Typing "KES 200" makes text. Formatting the number 200 as currency **looks** like KES 200 but stays a number you can add up.

**Keep it simple:** one or two colours (Jua gold for headers looks great), no rainbow tables. Use colour to **highlight what matters**, not decorate everything.
:::

:::tip
Alternating row colours (Format → Alternating colours) make long tables easier to read on a small screen.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Format Mama Akinyi's table so it's easy to read."
tasks:
  - id: "freeze"
    text: "Freeze row 1."
    check: "frozen_rows:1"
  - id: "bold"
    text: "Make the header row bold."
    check: "header_bold"
  - id: "currency"
    text: "Format the Amount (KES) column with thousand separators (no decimals)."
    check: "number_format:Amount (KES)=#,##0"
  - id: "date"
    text: "Format the Date column as a date like 4 Jan 2027."
    check: "number_format:Date=d mmm yyyy"
:::

:::quiz
- q: "Why freeze the header row?"
  options: ["So headers stay visible when you scroll", "To stop others editing", "To delete it"]
  answer: "So headers stay visible when you scroll"
  why: "You always know what each column means."
- q: "What's the difference between typing 'KES 200' and formatting 200 as currency?"
  options: ["Formatting keeps it a number you can calculate with", "No difference", "Typing is better for formulas"]
  answer: "Formatting keeps it a number you can calculate with"
  why: "Typed symbols turn numbers into text."
- q: "How should you use colour in tables?"
  options: ["To highlight what matters, with one or two colours", "As many colours as possible", "Never"]
  answer: "To highlight what matters, with one or two colours"
  why: "Simple is clearer."
:::

:::tutor
Menu names differ slightly across devices. Focus on the purpose of each format.
:::

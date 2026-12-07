---
id: "gws-w05-l13"
course: "google-workspace"
week: 5
order: 13
title: "Money that looks right"
goal: "You will format numbers as Kenyan shillings, make headers bold, fit column widths and freeze the top row."
duration_min: 15
status: "draft"
glossary:
  - en: "format"
    sw: "mpangilio"
  - en: "currency"
    sw: "sarafu"
  - en: "freeze"
    sw: "gandisha"
  - en: "width"
    sw: "upana"
  - en: "contribution"
    sw: "mchango"
---

:::video
script: video-script.md
:::

:::text
Numbers are easier to trust when they **look right**. Compare **1000** with **KSh 1,000.00**.

| To... | Do this |
|---|---|
| Show KSh | Select the cells → **Format** → **Number** → **Custom currency** → choose **Kenyan Shilling** |
| Bold headers | Select row 1 → **B** |
| Fit a column | **Double-click** the line between two column letters, for example between A and B |
| Freeze the top row | **View** → **Freeze** → **1 row**. The headers stay visible when you scroll down |
:::

:::illustration
src: images/chama-treasurer.webp
alt: "A chama treasurer at the hub entering contributions into a spreadsheet"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A confident young woman, the chama treasurer, at a village hub computer entering numbers from a small notebook, two group members looking on approvingly."
:::

:::tip
Freeze the top row in every long list. You will always know which column is which.
:::

:::try
type: sheets-sim
instructions: "Make the chama contributions sheet easy to read (example data)."
start:
  title: "Chama contributions"
  rows:
    - ["Member", "January", "February", "March"]
    - ["Achieng Otieno", 1000, 1000, 1000]
    - ["Mary Akinyi", 1000, 500, 1000]
    - ["Halima Said", 1000, 1000, 0]
    - ["Grace Wanjiru", 1200, 1000, 1000]
    - ["Esther Chebet", 1000, 1000, 1000]
tasks:
  - id: "kes"
    text: "Format B2 to D6 as Kenyan Shillings."
    check: "number_format:B2:D6=KES"
  - id: "bold"
    text: "Make row 1 bold."
    check: "bold_row:1"
  - id: "width"
    text: "Fit column A so every name shows in full."
    check: "column_fits:A"
  - id: "freeze"
    text: "Freeze the top row."
    check: "frozen_rows:1"
:::

:::quiz
- q: "How do you show numbers as Kenyan shillings?"
  options: ["Format, Number, Custom currency, Kenyan Shilling", "Type KSh in every cell by hand", "Insert, Table"]
  answer: "Format, Number, Custom currency, Kenyan Shilling"
  why: "Formatting changes how numbers look, not their value."
- q: "What does freezing the top row do?"
  options: ["Keeps the headers visible when you scroll", "Stops anyone editing", "Deletes row 1"]
  answer: "Keeps the headers visible when you scroll"
  why: "Frozen rows stay at the top."
- q: "A name is cut off in column A. How do you fix it quickly?"
  options: ["Double-click the line between A and B", "Delete the name", "Make the font red"]
  answer: "Double-click the line between A and B"
  why: "Double-clicking fits the column to the longest entry."
- q: "Why use number formats like currency?"
  options: ["So money is easy to read", "To make the file smaller", "To hide numbers"]
  answer: "So money is easy to read"
  why: "KSh 1,200 is clearer than 1200."
- q: "Why freeze the top row?"
  options: ["The headings stay visible when you scroll", "To lock the file", "To delete it"]
  answer: "The headings stay visible when you scroll"
  why: "View → Freeze → 1 row."
- q: "How do you make a column wider?"
  options: ["Drag its edge, or double-click the edge", "Delete it", "Type more"]
  answer: "Drag its edge, or double-click the edge"
  why: "Double-click fits the longest entry."
:::

:::tutor
Learners sometimes type "KSh 1,000" as text, which breaks formulas. Show that formatting keeps the number a number.
If Kenyan Shilling is hard to find, type "Kenyan" in the currency search box.
All names and amounts are examples.
:::

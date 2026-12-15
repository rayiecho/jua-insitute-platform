---
id: "da1-w04-l12"
course: "data-basics-spreadsheets"
week: 4
order: 12
title: "Stop mistakes: dropdowns and data validation"
goal: "You will add dropdown lists and rules so new data is entered correctly from the start."
duration_min: 15
status: "draft"
glossary:
  - en: "dropdown"
    sw: "orodha ya kuchagua"
  - en: "validation"
    sw: "uthibitisho"
  - en: "rule"
    sw: "kanuni"
  - en: "warning"
    sw: "onyo"
  - en: "reject"
    sw: "kukataa"
---

:::video
script: video-script.md
:::

:::text
Cleaning takes time. It's better to **prevent mess** in the first place.

**Data validation** sets rules for what can be typed in a cell. (Select cells → Data → Data validation.)

**1. Dropdown lists**: people choose instead of typing.
- Product: Mandazi, Chapati, Tea, Samosa, Juice
- Payment: Cash, M-Pesa

No more "mpesa" or "CHAPATI".

**2. Number rules**:
- Quantity must be a **whole number between 1 and 200**
- Amount must be **greater than 0**

**3. Date rules**: must be a valid date.

**Choose what happens with wrong entries:** **show a warning**, or **reject the input**. Rejecting is stricter; a warning is gentler.
:::

:::illustration
src: images/dropdown.webp
alt: "A shop assistant choosing 'Chapati' from a neat dropdown list on her phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young shop assistant at a counter tapping a phone that shows a small dropdown list of options with simple food icons (no readable text), customers in the background, bright daylight."
:::

:::text
**Where validation helps most:** any sheet that **several people** fill in, like a shared sales sheet, an attendance register, or survey data.

**Also add a short instruction** at the top or in a note: "Choose from the list. Quantity in whole numbers."

You'll use these skills again in Level 2, when you design data collection forms.
:::

:::tip
Use dropdowns for any column where the same few answers repeat. It makes counting and filtering perfect.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Make Mama Akinyi's sheet mistake-proof for her new assistant."
tasks:
  - id: "product"
    text: "Add a dropdown to the Product column with the 5 products."
    check: "validation_added:Product=list"
  - id: "payment"
    text: "Add a dropdown to Payment: Cash, M-Pesa."
    check: "validation_added:Payment=list"
  - id: "qty"
    text: "Quantity must be a whole number from 1 to 200; reject other input."
    check: "validation_added:Quantity=integer_between_1_200_reject"
  - id: "test"
    text: "Test it: try typing 'mpesa' in Payment. Was it rejected or warned? (Rejected/Warned)"
    check: "answer_given"
:::

:::quiz
- q: "Why use dropdown lists?"
  options: ["People choose from fixed options, so spelling stays consistent", "They look colourful", "They delete data"]
  answer: "People choose from fixed options, so spelling stays consistent"
  why: "Prevention beats cleaning."
- q: "Which is a sensible rule for Quantity?"
  options: ["A whole number from 1 to 200", "Any text", "Must be negative"]
  answer: "A whole number from 1 to 200"
  why: "It blocks impossible values."
- q: "When is validation most useful?"
  options: ["When several people enter data into the same sheet", "Never", "Only for one-person notes"]
  answer: "When several people enter data into the same sheet"
  why: "Shared sheets get messy fastest."
:::

:::tutor
The phone app may have limited validation options; the browser version has all of them. Explain the idea even if a learner can't set every rule on their device.
:::

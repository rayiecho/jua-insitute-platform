---
id: "da1-w08-l22"
course: "data-basics-spreadsheets"
week: 8
order: 22
title: "Capstone part 1: get and clean real records"
goal: "You will get real records from a small business (with permission), enter them neatly and clean them."
duration_min: 15
status: "draft"
type: "capstone"
glossary:
  - en: "capstone"
    sw: "mradi wa mwisho"
  - en: "records"
    sw: "kumbukumbu"
  - en: "permission"
    sw: "ruhusa"
  - en: "anonymise"
    sw: "kuficha utambulisho"
  - en: "clean"
    sw: "kusafisha"
---

:::video
script: video-script.md
:::

:::text
Your capstone: **analyse the real records of a small business** and give the owner useful recommendations.

**Step 1: Find a business and get permission.** A family shop, a salon, a farmer, a chama, a school canteen, or your own. Explain:
- What you'll do (analyse their records to help them decide something)
- That you'll keep their data private and share results only with them and your facilitator

**Step 2: Agree on one decision or question.** "Which products should I stock more?", "Which days are busiest?"

**Step 3: Get at least 30 records** (sales, expenses, harvests, attendance…). From a sales book, receipts, or an M-Pesa statement (with personal details removed).

**No business available?** Use Mama Akinyi's data, but you'll need to write your own questions and recommendations.
:::

:::illustration
src: images/capstone-records.webp
alt: "A young learner copying a shopkeeper's sales book into a spreadsheet on a phone with the owner watching"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A rural shop counter with an open handwritten sales book, a young learner typing the records into a phone spreadsheet, the shopkeeper watching approvingly, shelves of goods behind them, warm light."
:::

:::text
**Step 4: Enter and clean** using weeks 1–4:
- Neat headers, one record per row, units in headers
- Consistent spellings (dropdowns help)
- Remove duplicates, fix text numbers and dates
- **Remove or replace personal details** (customer names → "Customer 1")
- Keep a **cleaning log**

**Keep the original** (a photo of the book pages or the original file) in case you need to check something.
:::

:::warning
Only use records the owner agrees to share. Never share their data with anyone except your facilitator.
:::

:::try
type: submission
instructions: "Submit your cleaned dataset and cleaning log."
fields:
  - id: "business"
    label: "Business type and the question/decision you agreed with the owner"
    kind: "long_text"
    required: true
  - id: "permission"
    label: "Did the owner give permission? (Yes / It's my own business / Using practice data)"
    kind: "choice"
    options: ["Yes", "It's my own business", "Using practice data"]
    required: true
  - id: "sheet"
    label: "Link to your cleaned Google Sheet (viewer access for your facilitator)"
    kind: "link_or_upload"
    required: true
  - id: "log"
    label: "Your cleaning log"
    kind: "long_text"
    required: true
tasks:
  - id: "submit"
    text: "Submit your cleaned data."
    check: "submission_done"
:::

:::quiz
- q: "What should you do with customers' names in the records?"
  options: ["Replace them with labels like 'Customer 1'", "Share them publicly", "Make them bold"]
  answer: "Replace them with labels like 'Customer 1'"
  why: "Protect privacy."
- q: "Why agree on a question with the owner first?"
  options: ["So your analysis helps a real decision", "To make the data bigger", "It's not needed"]
  answer: "So your analysis helps a real decision"
  why: "Question first."
:::

:::tutor
Help learners find a willing business. If none, practice data is acceptable, but questions and recommendations must be their own.
:::

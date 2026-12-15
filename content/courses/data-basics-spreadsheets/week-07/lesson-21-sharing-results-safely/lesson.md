---
id: "da1-w07-l21"
course: "data-basics-spreadsheets"
week: 7
order: 21
title: "Sharing results: a one-page summary, shared safely"
goal: "You will write a short summary of your findings and share a spreadsheet safely with the right people."
duration_min: 15
status: "draft"
glossary:
  - en: "summary"
    sw: "muhtasari"
  - en: "recommendation"
    sw: "pendekezo"
  - en: "permission"
    sw: "ruhusa"
  - en: "view only"
    sw: "kuona tu"
  - en: "privacy"
    sw: "faragha"
---

:::video
script: video-script.md
:::

:::text
Your analysis only helps if people **understand it** and **act on it**.

**A one-page summary:**
1. **Question**: what you were asked
2. **Key findings**: 3 bullet points, each with a number
3. **One chart**: the most important one
4. **Recommendations**: 1–3 practical actions
5. **Limits**: what the data can't tell you ("only one month of data")

**Example recommendation:**
> "Tea and juice bring in over half of all sales. Keep them always in stock, especially in the mornings."
:::

:::illustration
src: images/sharing-summary.webp
alt: "A young woman presenting a one-page summary with a chart to a shop owner on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman and a smiling shop owner sitting together at a small table, looking at a phone showing a simple one-page layout with a chart and three bullet shapes (no readable text), cups of tea on the table, warm light."
:::

:::text
**Sharing a Google Sheet safely (Share button):**
- **Viewer**: can only look. Use this for most people.
- **Commenter**: can add comments.
- **Editor**: can change everything. Give this only to people you trust who need it.
- Avoid **"Anyone with the link"** for data with personal information.

**Protect personal data:** names, phone numbers, ID numbers, health details and money details are **private**. Share only what's needed, remove or hide personal columns, and follow your organisation's rules. In Kenya, the **Data Protection Act** sets rules for how personal data is handled; in Rwanda there's a similar data protection law.
:::

:::warning
Never post spreadsheets with people's phone numbers, ID numbers or marks in public WhatsApp groups or on social media.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Write a one-page summary (150–300 words) of Mama Akinyi's January sales using the 5 parts. Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 150
  max_words: 300
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write your summary: question, findings, chart description, recommendations, limits."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Is every finding supported by a number, and are my recommendations practical?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve it yourself."
    check: "draft_revised"
:::

:::quiz
- q: "Which sharing setting should most people get?"
  options: ["Viewer", "Editor", "Owner"]
  answer: "Viewer"
  why: "Give the least access needed."
- q: "Why include 'limits' in your summary?"
  options: ["So people don't over-trust the findings", "To make it longer", "To hide mistakes"]
  answer: "So people don't over-trust the findings"
  why: "Honest limits build trust."
- q: "Which data must be protected?"
  options: ["Phone numbers, ID numbers and personal details", "Product names only", "Nothing"]
  answer: "Phone numbers, ID numbers and personal details"
  why: "Personal data is private."
:::

:::tutor
Don't give legal advice; mention data protection laws exist and point to official sources. In feedback_only mode, never rewrite the summary.
:::

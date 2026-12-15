---
id: "da1-w08-l23"
course: "data-basics-spreadsheets"
week: 8
order: 23
title: "Capstone part 2: analyse and chart"
goal: "You will answer your questions using formulas, summary tables and charts."
duration_min: 15
status: "draft"
type: "capstone"
glossary:
  - en: "analyse"
    sw: "kuchambua"
  - en: "summary"
    sw: "muhtasari"
  - en: "chart"
    sw: "chati"
  - en: "finding"
    sw: "matokeo"
  - en: "evidence"
    sw: "ushahidi"
---

:::video
script: video-script.md
:::

:::text
Now answer the owner's question with the skills from weeks 3–7.

**Your analysis should include:**
1. **Overall numbers**: total, count, average, highest, lowest (SUM, COUNT, AVERAGE, MAX, MIN)
2. **A summary table** by group (product, day, payment…) using COUNTIF/SUMIF
3. **At least one IF or conditional formatting** to flag something important
4. **Percentages**: shares and/or change
5. **One or two honest charts** with clear titles and units

**Keep a "Summary" tab** separate from the raw data, with labels next to every number.
:::

:::illustration
src: images/capstone-analyse.webp
alt: "A young learner building a summary tab with a chart on a phone, the raw data tab visible behind"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young learner at a desk at night under a lamp, a phone showing a neat summary table and a gold column chart (no readable text), a notebook with handwritten questions beside it, focused expression."
:::

:::text
**Check your work:**
- Do the group totals add up to the overall total?
- Do your charts start at 0 (for columns and bars)?
- Can you explain every number?

**Write 3 key findings**, each with a number:
> "Saturday is the busiest day: 31% of weekly sales."
:::

:::tip
If a result surprises you, double-check the data and formulas before you trust it. Surprises are often errors, but sometimes they're the most valuable insight.
:::

:::try
type: submission
instructions: "Submit your analysis."
fields:
  - id: "sheet"
    label: "Link to your Google Sheet with a Summary tab and charts (viewer access)"
    kind: "link_or_upload"
    required: true
  - id: "findings"
    label: "Your 3 key findings, each with a number"
    kind: "long_text"
    required: true
  - id: "checks"
    label: "Did your group totals match the overall total? Explain any differences."
    kind: "text"
    required: true
tasks:
  - id: "submit"
    text: "Submit your analysis."
    check: "submission_done"
:::

:::quiz
- q: "Where should summary numbers go?"
  options: ["A separate Summary tab with labels", "Mixed into the raw data rows", "Nowhere"]
  answer: "A separate Summary tab with labels"
  why: "Keep raw data clean."
- q: "A result surprises you. What first?"
  options: ["Double-check the data and formulas", "Delete it", "Share it immediately"]
  answer: "Double-check the data and formulas"
  why: "Verify before you trust."
:::

:::tutor
Facilitators check for correct formulas, totals that reconcile, honest charts and clear findings.
:::

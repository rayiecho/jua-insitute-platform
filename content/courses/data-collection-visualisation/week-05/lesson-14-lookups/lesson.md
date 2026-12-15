---
id: "da2-w05-l14"
course: "data-collection-visualisation"
week: 5
order: 14
title: "Lookups: combining tables with XLOOKUP"
goal: "You will bring information from one table into another using XLOOKUP (or VLOOKUP)."
duration_min: 15
status: "draft"
glossary:
  - en: "lookup"
    sw: "kutafuta"
  - en: "key"
    sw: "ufunguo"
  - en: "match"
    sw: "kulingana"
  - en: "combine"
    sw: "kuunganisha"
  - en: "table"
    sw: "jedwali"
---

:::video
script: video-script.md
:::

:::text
Data often lives in **separate tables**:
- Survey answers (Respondent code, Village, answers…)
- A **village table** (Village, Sub-county, Distance to nearest town in km)

To analyse "Do people farther from town want the course more?", you need the distance **next to each answer**. That's a **lookup**.

**XLOOKUP** finds a value in one column and returns the matching value from another:
> **=XLOOKUP(D2, Villages!A:A, Villages!C:C)**
> Look for the village in D2 → in the village list (column A) → return the distance (column C)

The shared column (Village) is called the **key**. It must be spelled **exactly the same** in both tables.
:::

:::illustration
src: images/lookup.webp
alt: "Two tables connected by a golden thread through matching village names"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A clean illustration of two small tables side by side, a golden thread connecting matching rows (shown by matching village icons, no readable text), a young woman holding a phone watching the connection light up."
:::

:::text
**VLOOKUP** is an older function that does something similar:
> =VLOOKUP(D2, Villages!A:C, 3, FALSE)
> (Look for D2 in the first column of A:C, return column 3, **FALSE** = exact match)

Use **XLOOKUP** when available; it's simpler and more flexible. Always use **exact match**.

**If you see #N/A**, the value wasn't found. Usually it's a spelling difference or an extra space. Remember TRIM from Level 1.
:::

:::tip
Use codes as keys (like R01 or a village code) rather than long names. Codes are less likely to be misspelled.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "Add a Villages tab with distances (fictional): Ogwedhi 22 km, Nyang'oma 15 km, Koru 9 km, Muhoroni 0 km. Then look them up."
start:
  extra_tab:
    name: "Villages"
    columns: ["Village", "Distance to Muhoroni town (km)"]
    rows:
      - ["Ogwedhi", 22]
      - ["Nyang'oma", 15]
      - ["Koru", 9]
      - ["Muhoroni", 0]
tasks:
  - id: "lookup"
    text: "In a new column J, use XLOOKUP to bring each respondent's distance from the Villages tab."
    check: "formula_used:XLOOKUP|VLOOKUP;formula_filled:J2:J41"
  - id: "r01"
    text: "What distance does respondent R01 get?"
    check: "answer_equals:15"
  - id: "na"
    text: "Type 'Nyangoma' (no apostrophe) in one Village cell. What error appears?"
    check: "answer_contains:N/A"
:::

:::quiz
- q: "What does XLOOKUP do?"
  options: ["Finds a value and returns the matching value from another column", "Adds numbers", "Sorts a table"]
  answer: "Finds a value and returns the matching value from another column"
  why: "It combines tables."
- q: "What is a 'key' in a lookup?"
  options: ["The shared column that matches both tables", "A password", "The chart title"]
  answer: "The shared column that matches both tables"
  why: "It must match exactly."
- q: "A lookup shows #N/A. What's the most likely cause?"
  options: ["A spelling difference or extra space", "The phone is broken", "The numbers are too big"]
  answer: "A spelling difference or extra space"
  why: "Clean the key."
:::

:::tutor
Respondent R01 lives in Nyang'oma, so distance = 15 km (fictional). Apostrophes in "Nyang'oma" are a common source of mismatches.
:::

---
id: "da2-w04-l12"
course: "data-collection-visualisation"
week: 4
order: 12
title: "Managing and storing responses safely"
goal: "You will organise raw and clean data files, keep a data dictionary, and store data securely."
duration_min: 15
status: "draft"
glossary:
  - en: "raw data"
    sw: "data ghafi"
  - en: "data dictionary"
    sw: "kamusi ya data"
  - en: "version"
    sw: "toleo"
  - en: "secure"
    sw: "salama"
  - en: "access"
    sw: "ufikiaji"
---

:::video
script: video-script.md
:::

:::text
Professional data work is **organised**. Months later, you (or someone else) must be able to understand and trust your files.

**1. Keep raw data untouched.** Download the original responses into a file named **RAW**, and **never edit it**. Do all cleaning in a copy.

**2. Name files clearly:**
> YouthSurvey_RAW_2027-02-10
> YouthSurvey_CLEAN_v2_2027-02-12

**3. Write a data dictionary**: a short table explaining every column.

| Column | Meaning | Type | Values |
|---|---|---|---|
| Respondent | Code for each person | Text | R01–R40 |
| Has smartphone | Owns a smartphone | Yes/No | Yes, No |
| Weekly data spend (KES) | Money spent on data per week | Number | 0–1,000 |
:::

:::illustration
src: images/data-files.webp
alt: "Neatly labelled folders on a phone screen with a padlock icon"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A phone screen showing a tidy set of folders with simple colour tabs (no readable text), a small gold padlock icon in the corner, held by a young person at a desk with a notebook showing a small table."
:::

:::text
**4. Store securely:**
- Use your organisation's approved storage (e.g. Google Drive with a strong password and 2-step verification).
- Share with **only** the people who need it, at **viewer** level where possible.
- Don't keep personal data on shared or public computers, or forward it on WhatsApp.
- Keep a **backup**.

**5. Separate personal details** (names, phone numbers) from answers, linked only by the respondent code, and limit who can see them.
:::

:::tip
A data dictionary takes 15 minutes and saves hours of confusion later. Employers love seeing one in your portfolio.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "Organise the youth survey data like a professional."
tasks:
  - id: "raw"
    text: "Duplicate the data tab: name one 'RAW' and one 'CLEAN'."
    check: "tabs_named:RAW,CLEAN"
  - id: "dict"
    text: "Create a 'Dictionary' tab describing all 9 columns (meaning, type, values)."
    check: "tab_exists:Dictionary;row_count_in_tab:Dictionary>=9"
  - id: "share"
    text: "Which sharing level would you give a project partner who only needs to see results? (Viewer/Editor)"
    check: "answer_equals:Viewer"
:::

:::quiz
- q: "What should you do with raw data?"
  options: ["Keep it untouched and clean a copy", "Edit it directly", "Delete it after a day"]
  answer: "Keep it untouched and clean a copy"
  why: "Raw data is your safety net."
- q: "What is a data dictionary?"
  options: ["A table explaining every column", "A Kiswahili dictionary", "A list of passwords"]
  answer: "A table explaining every column"
  why: "It makes data understandable."
- q: "Where should personal details be kept?"
  options: ["Separately from answers, with limited access", "In a public WhatsApp group", "In the file name"]
  answer: "Separately from answers, with limited access"
  why: "Protect respondents."
:::

:::tutor
Emphasise habits employers value: raw/clean separation, clear names, data dictionaries and secure sharing.
:::

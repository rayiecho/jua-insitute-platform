---
id: "da2-w05-l15"
course: "data-collection-visualisation"
week: 5
order: 15
title: "Comparing groups fairly"
goal: "You will compare groups using percentages and averages, and avoid common mistakes in conclusions."
duration_min: 15
status: "draft"
glossary:
  - en: "compare"
    sw: "kulinganisha"
  - en: "proportion"
    sw: "uwiano"
  - en: "small sample"
    sw: "sampuli ndogo"
  - en: "cause"
    sw: "chanzo"
  - en: "correlation"
    sw: "uhusiano"
---

:::video
script: video-script.md
:::

:::text
**Compare percentages, not raw counts, when groups are different sizes.**

From the youth survey (fictional):

| Village | Said Yes | Total asked | % Yes |
|---|---|---|---|
| Nyang'oma | 11 | 14 | **78.6%** |
| Muhoroni | 5 | 10 | **50.0%** |
| Ogwedhi | 2 | 5 | **40.0%** |
| Koru | 4 | 11 | **36.4%** |

Raw counts say "Nyang'oma 11, Muhoroni 5". Percentages tell the fairer story.

**But be careful with small groups.** Ogwedhi has only **5** respondents; 2 people changing their answer would change the % a lot. Say so: "Only 5 people were surveyed in Ogwedhi, so this result is uncertain."
:::

:::illustration
src: images/compare-groups.webp
alt: "Four village groups of different sizes with gold portions showing the share who said yes"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. An illustration of four groups of simple figures of different sizes standing in a row, a gold portion of each group highlighted to show the share saying yes, a young analyst comparing them with a phone, clean warm colours."
:::

:::text
**Correlation is not causation.**
If people who spend more on data also want the course more, it doesn't mean spending on data **causes** wanting the course. Both could be linked to something else, like owning a smartphone or being a student.

**Write conclusions carefully:**
- ✅ "In this survey, smartphone owners were more likely to say Yes (17 of 28, 61%) than non-owners (5 of 12, 42%)."
- ❌ "Smartphones make young people want to learn."

**Report the numbers behind percentages** (17 of 28), so readers can judge them.
:::

:::tip
When you write '78.6%', also write how many people: '11 of 14'. It keeps you honest about small samples.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "Compare groups in the youth survey (fictional data)."
tasks:
  - id: "pct"
    text: "What % of all respondents own a smartphone?"
    check: "answer_equals:70"
  - id: "female"
    text: "How many female respondents said Yes to the course?"
    check: "answer_equals:14"
  - id: "conclusion"
    text: "Write one careful conclusion comparing two groups, with numbers (e.g. '17 of 28')."
    check: "answer_given"
:::

:::quiz
- q: "Groups have different sizes. What should you compare?"
  options: ["Percentages", "Raw counts only", "Nothing"]
  answer: "Percentages"
  why: "Percentages make groups comparable."
- q: "Why be careful with Ogwedhi's 40%?"
  options: ["Only 5 people were surveyed", "40% is too high", "Ogwedhi doesn't exist"]
  answer: "Only 5 people were surveyed"
  why: "Small samples are uncertain."
- q: "Two things rise together. What can you say?"
  options: ["They're linked in this data, but one may not cause the other", "One definitely causes the other", "The data is wrong"]
  answer: "They're linked in this data, but one may not cause the other"
  why: "Correlation is not causation."
:::

:::tutor
Fictional data: 28 of 40 own smartphones (70%); Yes among smartphone owners 17/28 (60.7%), non-owners 5/12 (41.7%); female Yes 14, male Yes 8.
:::

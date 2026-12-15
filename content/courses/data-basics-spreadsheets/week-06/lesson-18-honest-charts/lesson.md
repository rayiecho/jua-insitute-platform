---
id: "da1-w06-l18"
course: "data-basics-spreadsheets"
week: 6
order: 18
title: "Honest charts: don't mislead"
goal: "You will spot misleading charts and make charts that show the truth fairly."
duration_min: 15
status: "draft"
glossary:
  - en: "misleading"
    sw: "potofu"
  - en: "axis"
    sw: "mhimili"
  - en: "scale"
    sw: "kipimo"
  - en: "fair"
    sw: "haki"
  - en: "exaggerate"
    sw: "kutia chumvi"
---

:::video
script: video-script.md
:::

:::text
Charts can **lie** even when the numbers are true. Learn the tricks so you never use them, and so you can spot them in the news and adverts.

**Common tricks:**
1. **Cut y-axis**: starting the axis at 40 instead of 0 makes a small difference look huge. (Prices of 46 and 50 look like one is double the other.)
2. **Cherry-picking**: showing only the months that support your story.
3. **3D and tilted charts**: make some parts look bigger than they are.
4. **Missing units or titles**: readers guess wrongly.
5. **Different scales** side by side, so two charts can't be compared.
:::

:::illustration
src: images/honest-chart.webp
alt: "Two column charts side by side, one with a cut axis exaggerating a difference and one honest starting at zero"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A clean illustration of two simple column charts side by side: on the left two columns look dramatically different with an amber warning sign, on the right the same columns start at zero and look similar with a gold tick, no text."
:::

:::text
**Rules for honest charts:**
- **Column and bar charts start at 0.** Always.
- Line charts may zoom in, but **say so** clearly, and label the axis.
- Show the **full time period**, or explain why you chose a shorter one.
- Label **units** and **sources**: "Source: Mama Akinyi's sales records".
- If data is **fictional or estimated**, say so.

Honest charts build **trust**. People who present data honestly get trusted with bigger decisions.
:::

:::warning
Never change a chart to make results look better than they are. In jobs like M&E and research, misleading data can cost funding, careers and people's wellbeing.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "maize_prices.csv"
instructions: "Use the made-up maize prices. Compare honest and misleading charts."
tasks:
  - id: "line"
    text: "Make a line chart of Muhoroni maize prices across 12 months."
    check: "chart_created:line"
  - id: "highest"
    text: "In which month was the Muhoroni price highest?"
    check: "answer_equals:May"
  - id: "axis"
    text: "Set the vertical axis minimum to 40. Does the change look bigger or smaller? (Bigger/Smaller)"
    check: "answer_equals:Bigger"
  - id: "label"
    text: "Add a title with units and the note 'Fictional data for learning'."
    check: "chart_title_contains:KES"
:::

:::quiz
- q: "Where must the axis of a column chart start?"
  options: ["At 0", "At the smallest value", "Anywhere"]
  answer: "At 0"
  why: "Otherwise differences look bigger than they are."
- q: "What is cherry-picking?"
  options: ["Showing only data that supports your story", "Using red colours", "Sorting data"]
  answer: "Showing only data that supports your story"
  why: "Show the full picture."
- q: "Why label sources and units?"
  options: ["So readers understand and trust the chart", "To make it longer", "It's not needed"]
  answer: "So readers understand and trust the chart"
  why: "Transparency builds trust."
:::

:::tutor
In maize_prices.csv (fictional), the Muhoroni price is highest in May (60). Emphasise honesty and its importance in real data jobs.
:::

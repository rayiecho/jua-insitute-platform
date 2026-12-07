---
id: "gws-w06-l16"
course: "google-workspace"
week: 6
order: 16
title: "Charts that tell a story"
goal: "You will turn a table of numbers into a column chart and a pie chart."
duration_min: 15
status: "draft"
glossary:
  - en: "chart"
    sw: "chati"
  - en: "column chart"
    sw: "chati ya nguzo"
  - en: "pie chart"
    sw: "chati ya duara"
  - en: "title"
    sw: "kichwa"
---

:::video
script: video-script.md
:::

:::text
A **chart** turns numbers into a picture. People understand a picture faster than a table.

- A **column chart** compares amounts: which crop gave the most?
- A **pie chart** shows parts of a whole: what share of the harvest was maize?

**To make a chart:** select the table (with headers) → **Insert** → **Chart**. The **Chart editor** opens on the right. Under **Chart type**, choose **Column chart** or **Pie chart**.

**To add a title:** in the Chart editor click **Customise** → **Chart and axis titles**, and type it.
:::

:::illustration
src: images/harvest-chart.webp
alt: "A youth group member showing a harvest chart on a laptop to farmers"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young person at a farmers' meeting under a shade tree showing a colourful bar chart on a laptop to older farmers who are pointing and nodding."
:::

:::tip
Give every chart a clear title, like **Harvest 2026 by crop (kg)**. A chart without a title is a puzzle.
:::

:::try
type: sheets-sim
instructions: "Show the 2026 harvest as charts (example data)."
start:
  title: "Harvest totals"
  rows:
    - ["Crop", "Kg"]
    - ["Maize", 550]
    - ["Beans", 95]
    - ["Tomatoes", 150]
    - ["Sukuma wiki", 35]
tasks:
  - id: "column"
    text: "Select A1 to B5 and insert a column chart."
    check: "chart_exists:column"
  - id: "title"
    text: "Give the chart the title Harvest 2026 by crop (kg)."
    check: "chart_title:Harvest 2026 by crop (kg)"
  - id: "pie"
    text: "Insert a second chart from the same data, as a pie chart."
    check: "chart_exists:pie"
:::

:::quiz
- q: "Which chart compares amounts, like kg per crop?"
  options: ["Column chart", "Pie chart", "No chart"]
  answer: "Column chart"
  why: "Columns make it easy to see which is biggest."
- q: "Which chart shows parts of a whole?"
  options: ["Pie chart", "Column chart", "A table"]
  answer: "Pie chart"
  why: "Each slice is one part of the whole."
- q: "How do you start a chart?"
  options: ["Select the data, then Insert, Chart", "Press Ctrl + S", "Click Share"]
  answer: "Select the data, then Insert, Chart"
  why: "Sheets draws the chart from the cells you selected."
- q: "Which chart shows change over time, like sales each month?"
  options: ["Line chart", "Pie chart", "Table"]
  answer: "Line chart"
  why: "Lines show going up or down over time."
- q: "What should every chart have?"
  options: ["A clear title", "Many colours", "No labels"]
  answer: "A clear title"
  why: "The title says what the chart shows."
- q: "Before inserting a chart, what do you select?"
  options: ["The data, with its headings", "Only one cell", "Nothing"]
  answer: "The data, with its headings"
  why: "Then Insert → Chart."
:::

:::tutor
If the chart looks strange, check the selection includes the headers and no empty rows.
Sheets sometimes guesses the wrong chart type; show how to change it in the Chart editor.
These totals match the harvest record in lesson 15. The data is an example.
:::

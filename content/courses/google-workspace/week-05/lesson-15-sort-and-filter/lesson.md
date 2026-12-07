---
id: "gws-w05-l15"
course: "google-workspace"
week: 5
order: 15
title: "Sort and filter"
goal: "You will sort a farm harvest record from biggest to smallest and filter it to show one crop."
duration_min: 15
status: "draft"
glossary:
  - en: "sort"
    sw: "panga"
  - en: "filter"
    sw: "chuja"
  - en: "harvest"
    sw: "mavuno"
  - en: "crop"
    sw: "zao"
  - en: "kilograms"
    sw: "kilo"
---

:::video
script: video-script.md
:::

:::text
**Sort** puts rows in order, for example the **biggest harvest first**.

**Filter** hides the rows you don't need, for example **show only maize**.

**To sort:** click a cell with data → **Data** → **Sort range** → tick **Data has header row** → choose the column, for example **Kg**, and **Z → A** (biggest first) → **Sort**.

**To filter:** click a cell with data → **Data** → **Create a filter**. Small filter buttons appear in the headers. Click the one on **Crop**, untick everything except **Maize**, and click **OK**.

Nothing is deleted. To see all rows again, turn the filter off: **Data** → **Remove filter**.
:::

:::illustration
src: images/harvest-record.webp
alt: "A farmer weighing a sack of maize with a hanging scale while a young person records it"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A farmer weighing a sack of maize on a hanging scale at the edge of a green field, a young person beside him recording the weight in a notebook, harvest baskets around."
:::

:::tip
Always tick **Data has header row** when you sort, or your headings get mixed into the list.
:::

:::try
type: sheets-sim
instructions: "Look at a family farm's harvest record (example data)."
start:
  title: "Harvest record 2026"
  rows:
    - ["Date", "Crop", "Kg"]
    - ["4 Aug", "Maize", 180]
    - ["6 Aug", "Beans", 40]
    - ["11 Aug", "Sukuma wiki", 35]
    - ["15 Aug", "Maize", 220]
    - ["20 Aug", "Tomatoes", 90]
    - ["25 Aug", "Beans", 55]
    - ["2 Sep", "Maize", 150]
    - ["9 Sep", "Tomatoes", 60]
tasks:
  - id: "sort"
    text: "Sort the rows by Kg, biggest first (Z to A), with a header row."
    check: "sorted_by:C desc"
  - id: "top"
    text: "Which harvest is now at the top? (It should be Maize, 220 kg.)"
    check: "cell_equals:C2=220"
  - id: "filter"
    text: "Create a filter and show only Maize."
    check: "filter_on:B=Maize"
  - id: "count"
    text: "Count the maize rows you can see. (There should be 3.)"
    check: "visible_rows=3"
:::

:::quiz
- q: "You want the biggest harvest at the top. Which sort?"
  options: ["Z to A on the Kg column", "A to Z on the Date column", "No sort"]
  answer: "Z to A on the Kg column"
  why: "Z to A puts big numbers first."
- q: "Does a filter delete rows?"
  options: ["No, it only hides them", "Yes, for ever", "Only on Mondays"]
  answer: "No, it only hides them"
  why: "Remove the filter to see every row again."
- q: "Why tick Data has header row?"
  options: ["So the headings stay at the top", "To make the text bold", "To share the file"]
  answer: "So the headings stay at the top"
  why: "Without it, the headings get sorted into the list."
- q: "Which sort puts names in A to Z order?"
  options: ["Sort A → Z", "Sort Z → A", "Filter"]
  answer: "Sort A → Z"
  why: "Z → A is the reverse."
- q: "You only want to see rows for maize. What do you use?"
  options: ["A filter", "Delete the other rows", "A chart"]
  answer: "A filter"
  why: "Filters hide rows; they don't delete them."
- q: "How do you turn a filter off?"
  options: ["Click the filter button again (Remove filter)", "Delete the sheet", "Close the browser"]
  answer: "Click the filter button again (Remove filter)"
  why: "All rows come back."
:::

:::tutor
If a learner sorts only one column (by selecting just that column), the rows get mixed up. Always click one cell and use Sort range on the whole table, or select the whole table first.
Show how to undo a bad sort with Ctrl + Z.
Harvest weights are examples.
:::

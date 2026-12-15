---
id: "da1-w02-l05"
course: "data-basics-spreadsheets"
week: 2
order: 5
title: "Filtering data"
goal: "You will filter a table to show only the rows you need, and clear the filter afterwards."
duration_min: 15
status: "draft"
glossary:
  - en: "filter"
    sw: "kichujio"
  - en: "condition"
    sw: "sharti"
  - en: "hide"
    sw: "kuficha"
  - en: "show"
    sw: "kuonyesha"
  - en: "clear"
    sw: "kufuta"
---

:::video
script: video-script.md
:::

:::text
**Filtering** temporarily **hides rows you don't need** and shows only the ones that match a condition. The hidden data is **not deleted**.

**Questions filtering answers:**
- Show only **Tea** sales
- Show only **M-Pesa** payments
- Show only sales **above 200 KES**
- Show only one **date**

**How to filter in Google Sheets (phone):**
1. Select any cell in your table.
2. Tap the **⋮ menu** (or the filter icon) and choose **Create a filter**.
3. Filter buttons appear on each header. Tap the one on the column you want.
4. **Filter by values** (tick only "Tea"), or **filter by condition** (e.g. "Greater than 200").
:::

:::illustration
src: images/filtering.webp
alt: "A young woman using a funnel-shaped filter on a table of sales so only some rows remain"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A colourful illustration of a big friendly funnel above a table of rows, only gold-highlighted rows falling through into a neat short table below, a young woman holding a phone smiling, simple and clear."
:::

:::text
**Combine filters:** you can filter Product = Tea **and** Payment = M-Pesa at the same time.

**Read the row count:** many apps show how many rows match. That's a quick way to **count** things ("How many juice sales?").

**Always clear filters when you're done**, or the next person may think data is missing. Tap the filter button → **Select all**, or remove the filter.
:::

:::tip
Filtering is safer than deleting. Never delete rows just to look at part of your data.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Use filters on Mama Akinyi's data."
tasks:
  - id: "juice"
    text: "Filter Product to show only Juice. How many Juice sales are there?"
    check: "filter_applied:Product=Juice;answer_equals:9"
  - id: "over"
    text: "Clear that filter. Now filter Amount (KES) greater than 200. How many sales are above 200?"
    check: "filter_applied:Amount (KES)>200;answer_equals:27"
  - id: "clear"
    text: "Clear all filters."
    check: "no_filters"
:::

:::quiz
- q: "What happens to rows hidden by a filter?"
  options: ["They're hidden, not deleted", "They're deleted forever", "They move to another file"]
  answer: "They're hidden, not deleted"
  why: "Clear the filter to see them again."
- q: "You want only M-Pesa sales above 200. What do you do?"
  options: ["Filter Payment = M-Pesa and Amount > 200", "Delete all cash sales", "Sort by Date"]
  answer: "Filter Payment = M-Pesa and Amount > 200"
  why: "Filters can be combined."
- q: "Why clear filters when you're done?"
  options: ["So others don't think data is missing", "To save battery", "It's not needed"]
  answer: "So others don't think data is missing"
  why: "Leave the sheet as you found it."
:::

:::tutor
From shop_sales.csv: 9 Juice sales; 27 sales above 200. Help learners find the filter menu on their device.
:::

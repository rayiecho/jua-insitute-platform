---
id: "da1-w05-l14"
course: "data-basics-spreadsheets"
week: 5
order: 14
title: "COUNTIF and SUMIF: count and add by condition"
goal: "You will count and add values that match a condition, like total sales per product."
duration_min: 15
status: "draft"
glossary:
  - en: "count if"
    sw: "hesabu ikiwa"
  - en: "sum if"
    sw: "jumlisha ikiwa"
  - en: "criteria"
    sw: "vigezo"
  - en: "per"
    sw: "kwa kila"
  - en: "summary table"
    sw: "jedwali la muhtasari"
---

:::video
script: video-script.md
:::

:::text
Sometimes you don't want the total of everything; you want the total **for one group**.

**COUNTIF**: counts rows that match
> =COUNTIF(B2:B41, "Juice") → how many juice sales

**SUMIF**: adds values for rows that match
> =SUMIF(B2:B41, "Tea", E2:E41) → total money from tea

The SUMIF pattern: **where to look, what to look for, what to add**.

**With numbers:**
> =COUNTIF(E2:E41, ">200") → number of sales above 200
:::

:::illustration
src: images/countif.webp
alt: "Coins sorted into labelled baskets by product, with a young woman counting each basket"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. An illustration of five woven baskets in a row each with a simple product icon (mandazi, chapati, tea cup, samosa, juice), coins falling into each, a young woman with a phone counting, warm colours."
:::

:::text
**Build a summary table** with one row per product:

| Product | Number of sales | Total (KES) |
|---|---|---|
| Mandazi | =COUNTIF(B$2:B$41, H2) | =SUMIF(B$2:B$41, H2, E$2:E$41) |
| … | … | … |

Here the product name is in **H2**, so you can copy the formula down for each product. (The **$** keeps the data range fixed, from Lesson 9.)

**COUNTIFS and SUMIFS** work with **several conditions**:
> =SUMIFS(E2:E41, B2:B41, "Tea", F2:F41, "M-Pesa") → tea sales paid by M-Pesa
:::

:::tip
Check your summary: the totals for all products should add up to the overall SUM. If not, look for spelling problems in the data.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Build a product summary for Mama Akinyi."
tasks:
  - id: "count"
    text: "Use COUNTIF: how many Juice sales?"
    check: "formula_used:COUNTIF;answer_equals:9"
  - id: "sum"
    text: "Use SUMIF: total money from Tea?"
    check: "formula_used:SUMIF;answer_equals:3090"
  - id: "mpesa"
    text: "Use SUMIF: total paid by M-Pesa?"
    check: "formula_used:SUMIF;answer_equals:7115"
  - id: "table"
    text: "Build a summary table with Number of sales and Total for all 5 products. Which product earned the most?"
    check: "answer_equals:Tea"
  - id: "check"
    text: "Do your 5 product totals add up to 10,840? (Yes/No)"
    check: "answer_equals:Yes"
:::

:::quiz
- q: "What does =COUNTIF(B2:B41,\"Juice\") do?"
  options: ["Counts the rows where the product is Juice", "Adds up juice money", "Deletes juice rows"]
  answer: "Counts the rows where the product is Juice"
  why: "COUNTIF counts matches."
- q: "In =SUMIF(B2:B41,\"Tea\",E2:E41), what is E2:E41?"
  options: ["The values to add", "Where to look", "The condition"]
  answer: "The values to add"
  why: "Where to look, what to look for, what to add."
- q: "Your product totals don't add up to the overall total. What's a likely cause?"
  options: ["Spelling problems in the product column", "The phone is broken", "SUM is wrong"]
  answer: "Spelling problems in the product column"
  why: "\"Tea \" and \"Tea\" are counted differently."
:::

:::tutor
From shop_sales.csv: Juice 9 sales; totals: Tea 3,090; Juice 2,760; Chapati 2,280; Samosa 1,450; Mandazi 1,260 (sum 10,840); M-Pesa 7,115; Cash 3,725.
:::

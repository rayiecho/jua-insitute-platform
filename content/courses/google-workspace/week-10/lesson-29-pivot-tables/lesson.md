---
id: "gws-w10-l29"
course: "google-workspace"
week: 10
order: 29
title: "Pivot tables"
goal: "You will make a pivot table that adds up duka sales by item and by month."
duration_min: 15
status: "draft"
glossary:
  - en: "pivot table"
    sw: "jedwali egemezi"
  - en: "summary"
    sw: "muhtasari"
  - en: "sales"
    sw: "mauzo"
  - en: "month"
    sw: "mwezi"
---

:::video
script: video-script.md
:::

:::text
A **pivot table** makes a **summary** of a long list in seconds, without any formulas.

**Example question:** how much did each item sell in total? And in each month?

1. Select the table, with headers.
2. **Insert** → **Pivot table** → **New sheet** → **Create**.
3. In the **Pivot table editor**: next to **Rows**, click **Add** → **Item**.
4. Next to **Values**, click **Add** → **Sales**. It shows **SUM of Sales**.
5. Next to **Columns**, click **Add** → **Month**.
:::

:::illustration
src: images/duka-owner-laptop.webp
alt: "A duka owner studying a sales summary on a laptop at the counter"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A thoughtful young duka owner leaning on a wooden shop counter studying a summary table on a laptop, shelves of goods behind, a customer waiting with a smile."
:::

:::tip
Ask a clear question first, like "which item sells most?". Then build the pivot table to answer it.
:::

:::try
type: sheets-sim
instructions: "Summarise three months of duka sales (example data)."
start:
  title: "Duka sales Oct to Dec"
  rows:
    - ["Month", "Item", "Sales (KSh)"]
    - ["Oct", "Sugar", 3600]
    - ["Oct", "Soap", 1400]
    - ["Oct", "Maize flour", 4000]
    - ["Nov", "Sugar", 4500]
    - ["Nov", "Soap", 1260]
    - ["Nov", "Maize flour", 3800]
    - ["Dec", "Sugar", 5400]
    - ["Dec", "Soap", 1750]
    - ["Dec", "Maize flour", 4400]
tasks:
  - id: "pivot"
    text: "Insert a pivot table on a new sheet."
    check: "pivot_exists"
  - id: "rows"
    text: "Add Item to Rows and Sales to Values."
    check: "pivot_value:Sugar=13500"
  - id: "columns"
    text: "Add Month to Columns."
    check: "pivot_columns:Month"
  - id: "answer"
    text: "Which item sold most in total? (Sugar, KSh 13,500.)"
    check: "answer_given:Sugar"
:::

:::quiz
- q: "What does a pivot table do?"
  options: ["Makes a summary of a long list", "Draws pictures", "Sends emails"]
  answer: "Makes a summary of a long list"
  why: "It groups and adds your data for you."
- q: "Where do you start a pivot table?"
  options: ["Insert, Pivot table", "File, Download", "Format, Number"]
  answer: "Insert, Pivot table"
  why: "Select the data first, then Insert, Pivot table."
- q: "Sugar sold 3,600, 4,500 and 5,400. What is the total?"
  options: ["13,500", "5,400", "12,500"]
  answer: "13,500"
  why: "3,600 + 4,500 + 5,400 = 13,500."
- q: "Why use a pivot table?"
  options: ["To summarise lots of rows, like totals per item", "To draw pictures", "To send email"]
  answer: "To summarise lots of rows, like totals per item"
  why: "It groups and adds for you."
- q: "In a pivot table, what do you put in Rows?"
  options: ["What you want to group by, like Item", "Your password", "Nothing"]
  answer: "What you want to group by, like Item"
  why: "Then add Values like SUM of Amount."
- q: "Does a pivot table change your original data?"
  options: ["No", "Yes, it deletes it", "Yes, it sorts it forever"]
  answer: "No"
  why: "It only makes a summary."
:::

:::tutor
The pivot editor has many options; focus only on Rows, Columns and Values today.
Check totals: Sugar 13,500, Maize flour 12,200, Soap 4,410. Grand total 30,110.
Sales figures are examples.
:::

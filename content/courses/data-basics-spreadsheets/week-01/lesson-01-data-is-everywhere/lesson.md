---
id: "da1-w01-l01"
course: "data-basics-spreadsheets"
week: 1
order: 1
title: "Data is everywhere"
goal: "You will recognise data in everyday life and describe it using rows, columns and types of data."
duration_min: 15
status: "draft"
glossary:
  - en: "data"
    sw: "takwimu / data"
  - en: "record"
    sw: "rekodi"
  - en: "number"
    sw: "nambari"
  - en: "text"
    sw: "maandishi"
  - en: "date"
    sw: "tarehe"
---

:::video
script: video-script.md
:::

:::text
**Data** is information we can record, count or compare. You already use data every day:
- Your **M-Pesa or MoMo statement**: dates, amounts, who you paid
- A **school report**: subjects and marks
- A shopkeeper's **sales book**: what was sold, how many, for how much
- The **weather**: rain today, temperature, wind

Data becomes powerful when it's **organised**. A pile of receipts tells you little. The same receipts in a neat table can tell you which product sells best, which day is busiest, and whether the business is growing.

**People who can organise and understand data are needed everywhere**: NGOs, schools, clinics, SACCOs, shops, farms, county offices and big companies.
:::

:::illustration
src: images/data-everywhere.webp
alt: "A young woman looking at her phone's mobile money statement while a shopkeeper writes in a sales book"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small rural shop counter, a young woman checking a list of transactions on her phone, the shopkeeper beside her writing rows in a sales book, a school report card and a weather radio on the counter, warm light."
:::

:::text
**Data lives in tables.** A table has:
- **Rows**: one row for each record (one sale, one student, one survey answer)
- **Columns**: one column for each piece of information (date, product, amount)
- **Headers**: the names at the top of each column

| Date | Product | Quantity | Amount (KES) |
|---|---|---|---|
| 4 Jan | Mandazi | 19 | 190 |
| 4 Jan | Tea | 12 | 180 |

Here each **row is one sale**. Each **column is one fact** about the sale.

**Types of data:**
- **Numbers**: quantity, price, marks, age
- **Text**: names, products, villages
- **Dates and times**
- **Yes/No or categories**: paid / not paid, Form 2A / Form 2B
:::

:::tip
Throughout this programme you'll work with data from Mama Akinyi's shop near Muhoroni. The data is made up for learning, but it looks just like a real small business's records.
:::

:::try
type: sheet-sim
mode: "explore"
dataset: "shop_sales.csv"
instructions: "Open Mama Akinyi's sales data. Explore it and answer the questions."
tasks:
  - id: "rows"
    text: "How many sales (rows of data, not counting the header) are there?"
    check: "answer_equals:40"
  - id: "cols"
    text: "How many columns are there?"
    check: "answer_equals:6"
  - id: "first"
    text: "What product was sold in the first sale?"
    check: "answer_equals:Mandazi"
  - id: "type"
    text: "Which column contains text, not numbers: Quantity, Product or Amount?"
    check: "answer_equals:Product"
:::

:::quiz
- q: "In a sales table, what does one row usually represent?"
  options: ["One sale", "One product type for the whole year", "The header"]
  answer: "One sale"
  why: "Each row is one record."
- q: "What are headers?"
  options: ["The names at the top of each column", "The last row", "The total"]
  answer: "The names at the top of each column"
  why: "Headers tell you what each column means."
- q: "Which is a date?"
  options: ["4 January 2027", "Mandazi", "190"]
  answer: "4 January 2027"
  why: "Dates are their own data type."
- q: "Why is organised data useful?"
  options: ["It shows patterns like the best-selling product", "It uses more paper", "It hides information"]
  answer: "It shows patterns like the best-selling product"
  why: "Organised data answers questions."
:::

:::tutor
Ask learners where they already see data in their lives. Celebrate examples like chama records or farm harvest notes.
Keep language simple; many learners have never used a spreadsheet.
:::

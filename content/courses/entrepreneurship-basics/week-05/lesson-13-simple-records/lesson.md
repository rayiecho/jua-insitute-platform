---
id: "ent-w05-l13"
course: "entrepreneurship-basics"
week: 5
order: 13
title: "Keeping simple records: a sales book or a sheet"
goal: "You will keep a simple daily record of sales and spending, and use it to see if your business is making a profit."
duration_min: 15
status: "draft"
glossary:
  - en: "record"
    sw: "rekodi"
  - en: "sales"
    sw: "mauzo"
  - en: "expenses"
    sw: "matumizi"
  - en: "receipt"
    sw: "risiti"
  - en: "profit"
    sw: "faida"
---

:::video
script: video-script.md
:::

:::text
If you don't write it down, you don't really know if your business is making money. Many small business owners **feel** busy but can't say how much they earned last month.

**Keep two simple records every day:**

**1. Money in (sales)**

| Date | What was sold | Quantity | Amount | Paid by |
|---|---|---|---|---|
| 3 Feb | Chapati | 32 | 800 | Cash 500, M-Pesa 300 |

**2. Money out (expenses)**

| Date | What was bought | Amount | Receipt? |
|---|---|---|---|
| 3 Feb | Flour 2 kg | 280 | Yes |

**At the end of each week:** total money in − total money out = **profit (or loss) for the week.**
:::

:::illustration
src: images/sales-book.webp
alt: "A young man writing the day's sales in an exercise book at closing time beside his kiosk"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Evening at a small roadside kiosk, a young man under a single bulb writing neatly in an exercise book, a small cash tin and a phone beside him, a few remaining goods on the shelf."
:::

:::text
**Tools you can use:**
- An **exercise book**: simple, cheap, works without data.
- A **Google Sheet** (from the Google Workspace programme): adds totals automatically and is backed up.
- **Mobile money statements**: download them to check M-Pesa or MoMo payments.

**Good habits:**
- Write records **every day**, at the same time (closing time).
- Keep **receipts** for what you buy.
- Record **everything**, even small amounts like airtime for business calls.
- Check that **cash in the tin** matches what the book says.

Records also help you later: to **apply for loans or grants**, to show partners, and to know which products sell best.
:::

:::tip
If someone works with you, records protect both of you. Everyone can see where the money went.
:::

:::try
type: money-sim
mode: "budget"
instructions: "Here is one week of records for a small mandazi business. Work out the weekly profit."
start:
  country_from_profile: true
  record_mode: true
  sales: [3200, 2900, 3500, 3100, 3600, 4200, 2500]
  expenses:
    - name: "Flour"
      amount: 4200
    - name: "Cooking oil"
      amount: 3000
    - name: "Sugar"
      amount: 900
    - name: "Charcoal"
      amount: 1400
    - name: "Stall rent (week)"
      amount: 500
    - name: "Packaging"
      amount: 600
tasks:
  - id: "in"
    text: "Total money in for the week."
    check: "value_equals:total_sales=23000"
  - id: "out"
    text: "Total money out for the week."
    check: "value_equals:total_expenses=10600"
  - id: "profit"
    text: "Profit for the week."
    check: "value_equals:profit=12400"
:::

:::quiz
- q: "How do you find weekly profit?"
  options: ["Total money in − total money out", "Only count sales", "Count the cash in your pocket"]
  answer: "Total money in − total money out"
  why: "Simple, but powerful."
- q: "When is the best time to write records?"
  options: ["Every day, at the same time", "Once a year", "Only when you remember"]
  answer: "Every day, at the same time"
  why: "Daily habits keep records accurate."
- q: "Why keep receipts?"
  options: ["To prove and check what you spent", "To throw away later", "They aren't useful"]
  answer: "To prove and check what you spent"
  why: "Receipts support your records."
:::

:::tutor
Totals: sales 3,200 + 2,900 + 3,500 + 3,100 + 3,600 + 4,200 + 2,500 = 23,000; expenses 4,200 + 3,000 + 900 + 1,400 + 500 + 600 = 10,600; profit 12,400. Amounts are examples.
Note that this simple profit doesn't include the owner's time; discuss that if learners ask.
:::

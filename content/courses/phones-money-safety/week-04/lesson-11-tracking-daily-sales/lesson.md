---
id: "pms-w04-l11"
course: "phones-money-safety"
week: 4
order: 11
title: "Tracking daily sales"
goal: "You will close your day by counting cash and mobile money and checking they match your sales."
duration_min: 15
status: "draft"
glossary:
  - en: "sales"
    sw: "mauzo"
  - en: "cash"
    sw: "pesa taslimu"
  - en: "count"
    sw: "hesabu"
  - en: "loss"
    sw: "hasara"
  - en: "stock"
    sw: "bidhaa"
---

:::video
script: video-script.md
:::

:::text
At the end of each day, check that the money matches what you sold. This is called **closing the day**.

**Three numbers:**

1. **Sales recorded:** what your sales book says you sold today.
2. **Cash in the box:** count it.
3. **Mobile money received:** add up today's payment messages.

**Check:** cash + mobile money should equal sales recorded.

If it's **less**, something is wrong: a mistake, an unpaid customer, or someone taking money. Find out the same day, while you still remember.
:::

:::illustration
src: images/closing-day.webp
alt: "A shopkeeper counting cash at closing time with a notebook and phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young shopkeeper at closing time counting banknotes at a small wooden counter, a notebook and a phone beside her, a kerosene-style lamp glowing warmly."
:::

:::tip
Count stock too. If you sold 10 bread loaves, 10 should be missing from the shelf. Money and stock together tell the truth.
:::

:::try
type: money-sim
mode: "close-day"
instructions: "Close the day for Mama Grace's duka (example amounts)."
start:
  country_from_profile: true
  sales_book:
    - item: "Bread"
      qty: 10
      price: 60
    - item: "Sugar 1kg"
      qty: 3
      price: 180
    - item: "Soap"
      qty: 4
      price: 70
  cash_in_box: 720
  mobile_payments: [300, 400]
tasks:
  - id: "sales"
    text: "Add up today's sales from the sales book. (It should be 1,420.)"
    check: "answer_matches:1420"
  - id: "received"
    text: "Add cash and mobile money received. (720 + 700 = 1,420.)"
    check: "answer_matches:1420"
  - id: "match"
    text: "Do they match? Choose Yes or No."
    check: "answer_matches:yes"
  - id: "save"
    text: "Save today's closing record."
    check: "day_closed"
:::

:::quiz
- q: "At closing, what should cash plus mobile money equal?"
  options: ["Sales recorded today", "Yesterday's sales", "The rent"]
  answer: "Sales recorded today"
  why: "If they don't match, investigate."
- q: "Cash is 200 less than sales. When should you investigate?"
  options: ["The same day", "Next month", "Never"]
  answer: "The same day"
  why: "It's easier to find the reason while you remember."
- q: "Why count stock too?"
  options: ["Stock and money together show the truth", "It's a waste of time", "To make the shelf look full"]
  answer: "Stock and money together show the truth"
  why: "Missing stock with no money is a loss."
- q: "Bread 600, sugar 540, soap 280. What were the total sales?"
  options: ["1,420", "1,320", "1,520"]
  answer: "1,420"
  why: "600 + 540 + 280 = 1,420."
- q: "Cash 720 and mobile money 700. Does it match sales of 1,420?"
  options: ["Yes", "No", "Can't tell"]
  answer: "Yes"
  why: "720 + 700 = 1,420."
- q: "Which three numbers do you find when closing the day?"
  options: ["Sales, cash in the box, mobile money received", "Customers, chairs, lights", "Only cash"]
  answer: "Sales, cash in the box, mobile money received"
  why: "Then check they match."
:::

:::tutor
Check the maths: bread 10 × 60 = 600, sugar 3 × 180 = 540, soap 4 × 70 = 280; total 1,420. Cash 720 + mobile 700 = 1,420.
A real example: a small business owner found losses only after comparing daily records with the money handed over. Encourage daily closing, done together with any staff.
:::

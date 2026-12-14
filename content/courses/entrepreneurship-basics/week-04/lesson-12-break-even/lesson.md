---
id: "ent-w04-l12"
course: "entrepreneurship-basics"
week: 4
order: 12
title: "Break-even: how many sales before you make money"
goal: "You will calculate how many sales you need each month to cover your costs, and decide if that is realistic."
duration_min: 15
status: "draft"
glossary:
  - en: "break-even"
    sw: "kufidia gharama"
  - en: "target"
    sw: "lengo"
  - en: "realistic"
    sw: "halisi"
  - en: "monthly"
    sw: "kila mwezi"
  - en: "loss"
    sw: "hasara"
---

:::video
script: video-script.md
:::

:::text
**Break-even** is the number of sales where you **cover all your costs**: no profit, no loss. Every sale after that is profit.

**The formula:**
> **Break-even sales = Fixed costs ÷ Profit per item**

**Akinyi's example:**
- Fixed costs: **2,000 a month**
- Profit per chapati: 25 − 15 = **10**
- Break-even: 2,000 ÷ 10 = **200 chapati a month**

That's about **7 chapati a day** (over 30 days). If she sells 30 a day (900 a month):
- Profit = (900 − 200) × 10 = **7,000 a month**
:::

:::illustration
src: images/break-even.webp
alt: "A simple illustrated chart with a rising line crossing a flat cost line, and a young woman pointing at the crossing point"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman in front of a simple hand-drawn chart on a wall, a rising gold line crossing a flat amber line, her finger pointing at the crossing point, a small food stall setting around her."
:::

:::text
**Is your break-even realistic?** Compare it with your tests from week 2.
- If you need 200 sales a month and tests showed 30 a day, **good**.
- If you need 2,000 sales a month and tests showed 5 a day, **rethink**: lower fixed costs, raise the price (if customers accept), cut variable costs, or find more customers.

**Why this matters:** a business can feel busy and still lose money. Break-even tells you the **minimum** you must sell. Many businesses fail because **fixed costs** (rent, staff) were set before the owner knew this number.
:::

:::warning
Before signing rent or hiring staff, calculate your new break-even. If you can't realistically reach it, don't take on the cost yet.
:::

:::try
type: money-sim
mode: "break-even"
instructions: "Calculate break-even for two businesses, then for your own idea."
start:
  country_from_profile: true
  scenarios:
    - name: "Printing kiosk"
      fixed_costs_month: 6000
      price: 10
      unit_cost: 4
    - name: "Tailoring (bags)"
      fixed_costs_month: 3000
      price: 500
      unit_cost: 300
tasks:
  - id: "print"
    text: "Break-even pages per month for the printing kiosk?"
    check: "value_equals:break_even_units_1=1000"
  - id: "bags"
    text: "Break-even bags per month for the tailor?"
    check: "value_equals:break_even_units_2=15"
  - id: "own"
    text: "Calculate break-even for your own idea and say if it's realistic."
    check: "answer_given"
:::

:::quiz
- q: "What is the break-even formula?"
  options: ["Fixed costs ÷ profit per item", "Price × cost", "Fixed costs + price"]
  answer: "Fixed costs ÷ profit per item"
  why: "It tells you the minimum sales needed."
- q: "Fixed costs are 3,000 and profit per bag is 200. Break-even is…"
  options: ["15 bags", "200 bags", "3,200 bags"]
  answer: "15 bags"
  why: "3,000 ÷ 200 = 15."
- q: "Your break-even is far above what you can sell. What should you do?"
  options: ["Lower fixed costs, adjust price or costs, or find more customers", "Hire more staff", "Sign a bigger rent"]
  answer: "Lower fixed costs, adjust price or costs, or find more customers"
  why: "Make the numbers work first."
:::

:::tutor
Check calculations carefully: 6,000 ÷ (10 − 4) = 1,000 pages; 3,000 ÷ (500 − 300) = 15 bags. Amounts are examples.
Connect break-even to the danger of taking on fixed costs too early.
:::

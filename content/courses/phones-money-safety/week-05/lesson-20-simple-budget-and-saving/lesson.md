---
id: "pms-w05-l20"
course: "phones-money-safety"
week: 5
order: 20
title: "A simple budget and saving goals"
goal: "You will plan a simple budget, separate needs from wants, and set a saving goal, even with irregular income."
duration_min: 15
status: "draft"
glossary:
  - en: "budget"
    sw: "bajeti"
  - en: "income"
    sw: "mapato"
  - en: "expense"
    sw: "matumizi"
  - en: "needs"
    sw: "mahitaji"
  - en: "wants"
    sw: "matamanio"
  - en: "emergency fund"
    sw: "akiba ya dharura"
---

:::video
script: video-script.md
:::

:::text
A **budget** is a simple plan: money coming in (**income**) and money going out (**expenses**), so you decide where your money goes, before it disappears.

**Step 1: Income.** Write what you expect this week or month. If your income changes (casual work, farming, small business), plan with the **lowest** amount you usually get.

**Step 2: Needs first.** Food, rent, school fees, transport to work, and business stock.

**Step 3: Then wants.** New clothes, outings, extra airtime. Wants are fine, after needs.

**Step 4: Save something, even small.** Pay yourself first: put aside savings **as soon as money comes in**, not from what's left at the end.

**Two kinds of saving:**
- An **emergency fund**: for sickness, a broken phone, or a slow business week. Aim to build up enough for about **one month of needs**, slowly.
- A **goal**: a sewing machine, a course, stock for your duka. Give it an amount and a date.

You can use your mobile money savings or lock-savings features to keep savings separate, so you aren't tempted to spend them.
:::

:::illustration
src: images/budget-jars.webp
alt: "Money divided into four jars labelled with pictures: food, rent, savings, and fun"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Four clay jars on a wooden table in a rural home, each with a simple picture symbol (food, house, a gold coin star for savings, a small smile for fun), coins being placed in the savings jar first."
:::

:::tip
Track your spending for one week by writing every expense, even small ones like tea and airtime. Most people are surprised where their money goes.
:::

:::try
type: money-sim
mode: "budget"
instructions: "Achieng earns about 6,000 a month from tailoring (example; use your own currency). Help her plan her month."
start:
  country_from_profile: true
  income: 6000
  expenses:
    - name: "Food"
      kind: "need"
      amount: 2500
    - name: "Rent share"
      kind: "need"
      amount: 1500
    - name: "Thread and fabric for work"
      kind: "need"
      amount: 800
    - name: "Transport"
      kind: "need"
      amount: 400
    - name: "New shoes"
      kind: "want"
      amount: 1200
    - name: "Extra data bundles"
      kind: "want"
      amount: 500
tasks:
  - id: "sort"
    text: "Mark each expense as a need or a want."
    check: "expenses_sorted_correctly"
  - id: "save-first"
    text: "Put at least 500 into savings first."
    check: "savings>=500"
  - id: "balance"
    text: "Adjust the wants so the budget doesn't spend more than the income."
    check: "budget_balanced"
  - id: "goal"
    text: "Set a saving goal: a sewing machine for 12,000. How many months at your saving rate?"
    check: "goal_months_calculated"
:::

:::quiz
- q: "Which is a need?"
  options: ["Rent", "New shoes for a party", "Extra data for videos"]
  answer: "Rent"
  why: "Needs come first in a budget."
- q: "When is the best time to save?"
  options: ["As soon as money comes in", "At the end of the month, from what's left", "Only when you get a bonus"]
  answer: "As soon as money comes in"
  why: "Pay yourself first."
- q: "With income that changes, how should you plan?"
  options: ["With the lowest amount you usually get", "With the highest amount ever", "Without a plan"]
  answer: "With the lowest amount you usually get"
  why: "That way your plan still works in a slow week."
:::

:::tutor
Amounts are examples. Let learners use their real situation and currency (KES or RWF) if they want, but never ask them to share private balances.
Link back to the chama lesson (week 4) for group saving.
:::

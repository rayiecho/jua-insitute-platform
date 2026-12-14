---
id: "ent-w04-l10"
course: "entrepreneurship-basics"
week: 4
order: 10
title: "Costs: fixed and variable"
goal: "You will list every cost of your business and sort them into fixed and variable costs."
duration_min: 15
status: "draft"
glossary:
  - en: "cost"
    sw: "gharama"
  - en: "fixed cost"
    sw: "gharama isiyobadilika"
  - en: "variable cost"
    sw: "gharama inayobadilika"
  - en: "rent"
    sw: "kodi"
  - en: "stock"
    sw: "bidhaa za kuuza"
---

:::video
script: video-script.md
:::

:::text
Many small businesses fail not because nobody buys, but because the owner **didn't know the real costs**.

**Two types of costs:**

**1. Fixed costs**: you pay them **every month, even if you sell nothing.**
- Rent, electricity standing charges, internet, staff salaries, phone bundles for the business, licences

**2. Variable costs**: they go **up when you sell more**, and down when you sell less.
- Ingredients (flour, oil), fabric, printing paper and ink, packaging, transport per delivery

**Example: Akinyi's chapati stand (per month, examples)**

| Cost | Type | Amount |
|---|---|---|
| Stall rent | Fixed | 1,500 |
| Charcoal / gas | Variable | about 6 per chapati |
| Flour and oil | Variable | about 9 per chapati |
| Business phone bundle | Fixed | 500 |

Fixed costs: 1,500 + 500 = **2,000 a month**. Variable cost: 6 + 9 = **15 per chapati**.
:::

:::illustration
src: images/costs-sorting.webp
alt: "A young woman sorting her business costs into two columns in a notebook, with flour and a charcoal jiko beside her"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a wooden table outside a small kitchen, writing two neat columns in a notebook, a bag of flour, a bottle of cooking oil and a small charcoal jiko beside her, morning light."
:::

:::text
**Don't forget hidden costs:**
- **Your own time**: if you work 6 hours a day, that has value.
- **Transport** to buy stock
- **Waste**: food that doesn't sell, damaged stock
- **Mobile money charges** on payments
- **Repairs and replacing tools**

**Keep fixed costs low at the start.** High fixed costs (like expensive rent) mean you must sell a lot every month just to survive. Many businesses close because rent and salaries came before steady customers.
:::

:::warning
Be very careful with big fixed costs (rent, staff) before you have steady sales. They keep coming even in slow months.
:::

:::try
type: money-sim
mode: "budget"
instructions: "List the costs for your business idea. Sort each one as fixed or variable."
start:
  country_from_profile: true
  income: 0
  cost_sorting: true
  expenses:
    - name: "Stall rent"
      kind: "fixed"
      amount: 1500
    - name: "Flour and oil per chapati"
      kind: "variable"
      amount: 9
    - name: "Charcoal per chapati"
      kind: "variable"
      amount: 6
    - name: "Business phone bundle"
      kind: "fixed"
      amount: 500
    - name: "Paper bags per sale"
      kind: "variable"
      amount: 2
tasks:
  - id: "sort"
    text: "Sort each cost as fixed or variable."
    check: "expenses_sorted_correctly"
  - id: "own"
    text: "Add 5 costs for your own business idea and sort them."
    check: "own_costs_added>=5"
:::

:::quiz
- q: "Which is a fixed cost?"
  options: ["Monthly stall rent", "Flour per chapati", "Paper bags per sale"]
  answer: "Monthly stall rent"
  why: "You pay it even if you sell nothing."
- q: "Which is a variable cost for a tailor?"
  options: ["Fabric for each dress", "Monthly rent", "Licence fee"]
  answer: "Fabric for each dress"
  why: "It goes up as you sell more."
- q: "Why keep fixed costs low at the start?"
  options: ["They must be paid even in slow months", "They're illegal", "Customers prefer it"]
  answer: "They must be paid even in slow months"
  why: "High fixed costs make survival hard."
:::

:::tutor
Amounts are examples. Help learners list realistic local costs for their own idea; encourage them to check prices in their market rather than guess.
:::

---
id: "ent-w05-l14"
course: "entrepreneurship-basics"
week: 5
order: 14
title: "Separating business and personal money"
goal: "You will keep business money separate from personal money and pay yourself a fixed amount."
duration_min: 15
status: "draft"
glossary:
  - en: "separate"
    sw: "kutenganisha"
  - en: "salary"
    sw: "mshahara"
  - en: "till number"
    sw: "namba ya till"
  - en: "account"
    sw: "akaunti"
  - en: "withdraw"
    sw: "kutoa pesa"
---

:::video
script: video-script.md
:::

:::text
One of the most common small business problems: **mixing business money and personal money.**

It looks like this: you sell 2,000 today, use 500 for fare, 300 for lunch, send 400 home… and tomorrow there's no money to buy stock. The business looks like it failed, but the money was **spent, not lost.**

**How to separate them:**
1. **A separate place for business money**: a different wallet or tin, a separate mobile money number, or a business till.
2. **All sales go into the business place.** All business costs come out of it.
3. **Pay yourself a fixed amount** (a small salary) weekly or monthly, not whatever you need that day.
4. **Never take stock money** for personal use.
:::

:::illustration
src: images/two-wallets.webp
alt: "A young woman putting money into two separate labelled tins, one for business and one for home"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a table with two clearly different tins (one gold, one amber, with simple pictures of a shop and a house), placing coins and notes carefully into the shop tin, calm evening light."
:::

:::text
**Mobile money for business:**
- **Kenya**: M-Pesa offers business tools such as **Buy Goods (till numbers)** for receiving payments; check Safaricom's official channels for current requirements and charges.
- **Rwanda**: MTN MoMo and Airtel Money have merchant/business options; check their official channels.

These keep business payments separate and create a **statement** you can use as records.

**How much should you pay yourself?** Start small, after the business covers its costs. As profit grows, your salary can grow. Paying yourself something fixed helps you plan your personal life and protects the business.
:::

:::warning
Charges and requirements for business mobile money accounts change. Always check the provider's official website or shop, not social media posts.
:::

:::try
type: money-sim
mode: "budget"
instructions: "Brian sells phone accessories. Help him separate business and personal spending for one week."
start:
  country_from_profile: true
  income: 9000
  separate_mode: true
  expenses:
    - name: "New stock (chargers, cases)"
      kind: "business"
      amount: 4000
    - name: "Lunch with friends"
      kind: "personal"
      amount: 600
    - name: "Business airtime and data"
      kind: "business"
      amount: 300
    - name: "Fare to visit family"
      kind: "personal"
      amount: 500
    - name: "Stall rent"
      kind: "business"
      amount: 1000
tasks:
  - id: "sort"
    text: "Mark each expense as business or personal."
    check: "expenses_sorted_correctly"
  - id: "salary"
    text: "Set a fixed weekly salary for Brian that still leaves money to restock."
    check: "salary_set_and_restock_ok"
:::

:::quiz
- q: "Why do many small businesses run out of stock money?"
  options: ["Business money is spent on personal things", "Customers stop buying overnight", "Stock is free"]
  answer: "Business money is spent on personal things"
  why: "Mixing money hides where it went."
- q: "What's the best way to pay yourself?"
  options: ["A fixed amount weekly or monthly", "Whatever you need each day", "Never"]
  answer: "A fixed amount weekly or monthly"
  why: "It protects the business."
- q: "Where should you check current business mobile money charges?"
  options: ["The provider's official website or shop", "A WhatsApp forward", "A random TikTok"]
  answer: "The provider's official website or shop"
  why: "Official sources are accurate."
:::

:::tutor
Don't quote specific current mobile money fees or requirements; they change. Point learners to official provider channels.
Be sensitive: many learners support family from small incomes. Help them plan a fixed family contribution rather than taking from stock money.
:::

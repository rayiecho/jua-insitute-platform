---
id: "dmk-w07-l20"
course: "digital-marketing-business"
week: 7
order: 20
title: "Small paid ads: when they're worth it, and how much"
goal: "You will decide when a small paid ad makes sense, set a safe budget, and work out whether it made money."
duration_min: 15
status: "draft"
glossary:
  - en: "advert"
    sw: "tangazo"
  - en: "budget"
    sw: "bajeti"
  - en: "cost"
    sw: "gharama"
  - en: "profit"
    sw: "faida"
  - en: "boost"
    sw: "kukuza tangazo"
---

:::video
script: video-script.md
:::

:::text
Facebook, Instagram and TikTok let you **pay to show a post to more people** (often called "boosting"). It can help, but it can also waste money.

**Only consider paid ads when:**
1. Your **free marketing already works** a little (people enquire and buy).
2. You have a **post that already performed well** for free.
3. You know your **profit per sale**.
4. You can **handle more orders** (stock, time, delivery).

**Start small**: a small amount for a few days, targeting people **near you** (your town or county), in the right age group.

**The key question: did the ad make more profit than it cost?**
:::

:::illustration
src: images/ad-budget.webp
alt: "A young shop owner comparing ad cost and sales on a simple paper calculation"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man in a small shoe shop with a notebook showing two simple columns, a calculator and a phone beside it, thoughtful expression, shelves of shoes behind him."
:::

:::text
**Example (amounts are examples):**
- Ad cost: **500**
- Orders from the ad: **6 pairs of sandals**
- Profit per pair (price − cost of making): **150**
- Total profit from ad sales: 6 × 150 = **900**
- **Profit after the ad: 900 − 500 = 400** ✅ worth it

If only 2 pairs sold: 2 × 150 = 300 profit, minus 500 ad = **−200** ❌ the ad lost money.

**Watch out:**
- Pay only through the **official app** (Meta Ads, TikTok Ads). Ignore people who DM you offering "cheap guaranteed ads"; many are scams.
- Set a **daily limit** so you can't overspend.
- Never borrow money to pay for ads.
:::

:::warning
Fake 'ad agents' often message small businesses promising thousands of customers. Only pay through the platform's official ad tools.
:::

:::try
type: money-sim
mode: "break-even"
instructions: "Grace runs a small sandal business. Each pair costs her 350 to make and sells for 500. Work out whether her ads made money."
start:
  country_from_profile: true
  price: 500
  unit_cost: 350
  scenarios:
    - name: "Ad A"
      ad_cost: 600
      sales: 5
    - name: "Ad B"
      ad_cost: 600
      sales: 2
    - name: "Free WhatsApp status"
      ad_cost: 0
      sales: 3
tasks:
  - id: "profit"
    text: "Calculate the profit per pair."
    check: "value_equals:profit_per_unit=150"
  - id: "result"
    text: "Calculate profit after ad cost for each scenario."
    check: "scenario_results_correct"
  - id: "breakeven"
    text: "How many pairs must Ad A sell just to cover its cost?"
    check: "value_equals:break_even_units=4"
:::

:::quiz
- q: "When should a small business consider paid ads?"
  options: ["When free marketing already works and it knows its profit per sale", "On the first day of business", "When it has no stock"]
  answer: "When free marketing already works and it knows its profit per sale"
  why: "Ads amplify what already works."
- q: "An ad costs 500 and brings 300 profit from sales. What's the result?"
  options: ["A loss of 200", "A profit of 800", "A profit of 300"]
  answer: "A loss of 200"
  why: "300 − 500 = −200."
- q: "Someone DMs you offering 'guaranteed 10,000 customers' ads. What do you do?"
  options: ["Ignore it; only use official ad tools", "Pay them quickly", "Send your password"]
  answer: "Ignore it; only use official ad tools"
  why: "This is a common scam."
:::

:::tutor
Amounts are examples. Never encourage learners to borrow for advertising. Check maths carefully and show working.
:::

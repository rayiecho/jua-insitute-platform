---
id: "ent-w04-l11"
course: "entrepreneurship-basics"
week: 4
order: 11
title: "Pricing for profit"
goal: "You will set a price that covers your costs, gives a profit, and makes sense to your customers."
duration_min: 15
status: "draft"
glossary:
  - en: "price"
    sw: "bei"
  - en: "profit"
    sw: "faida"
  - en: "margin"
    sw: "faida kwa kila kitu"
  - en: "loss"
    sw: "hasara"
  - en: "value"
    sw: "thamani"
---

:::video
script: video-script.md
:::

:::text
**Profit = Price − Cost.** If your price is too low, you work hard and lose money.

**Three things decide a good price:**
1. **Your costs**: the price must be **higher than the cost per item** (variable cost plus a share of fixed costs).
2. **What customers will pay**: check what they pay now and what they value.
3. **Competitors' prices**: you can be higher if you offer more value (closer, better, faster).

**Profit per item (contribution):**
> Price − variable cost per item
> Akinyi sells chapati at **25**. Variable cost is **15**. Each chapati contributes **10** towards fixed costs and profit.

**Common pricing mistakes:**
- Copying a competitor's price without knowing your own costs
- Pricing too low to "attract customers", and never making a profit
- Forgetting transport, waste and your time
- Changing prices randomly, which confuses customers
:::

:::illustration
src: images/pricing-board.webp
alt: "A young shop owner writing new prices on a small chalkboard after calculating costs"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small kiosk with a chalkboard price list (only numbers and simple food drawings, no words), a young man writing a price with chalk, a notebook with calculations open beside him, afternoon light."
:::

:::text
**Pricing tips:**
- **Bundles**: "5 mandazi for 45" (sells more, still profitable)
- **Small and large sizes**: different prices for different budgets
- **Don't apologise for fair prices.** Explain the value: freshness, convenience, quality.
- **Review prices** when costs go up (e.g. flour prices rise).
:::

:::tip
Never set a price below your variable cost. Every sale would lose you money.
:::

:::try
type: money-sim
mode: "break-even"
instructions: "Akinyi's chapati costs 15 to make (variable cost). Test different prices and see the profit per chapati."
start:
  country_from_profile: true
  unit_cost: 15
  fixed_costs_month: 2000
  price_options: [12, 20, 25, 30]
tasks:
  - id: "loss"
    text: "Which price loses money on every chapati?"
    check: "value_equals:loss_price=12"
  - id: "contribution"
    text: "What's the profit per chapati at a price of 25?"
    check: "value_equals:profit_per_unit=10"
  - id: "own"
    text: "Set a price for your own product and calculate profit per item."
    check: "answer_given"
:::

:::quiz
- q: "What is profit per item?"
  options: ["Price − variable cost per item", "Price + cost", "Only the price"]
  answer: "Price − variable cost per item"
  why: "That's what each sale contributes."
- q: "Chapati costs 15 to make and sells for 12. What happens?"
  options: ["You lose 3 on every chapati", "You gain 3", "You break even"]
  answer: "You lose 3 on every chapati"
  why: "Never price below variable cost."
- q: "Flour prices go up. What should you do?"
  options: ["Review your price", "Keep the price and hope", "Stop recording costs"]
  answer: "Review your price"
  why: "Prices should follow costs."
:::

:::tutor
Amounts are examples. Check learners' maths step by step. Encourage fair pricing explained through value, not underpricing.
:::

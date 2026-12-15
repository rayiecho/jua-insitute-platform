---
id: "da1-w07-l20"
course: "data-basics-spreadsheets"
week: 7
order: 20
title: "From numbers to insights: percentages and comparisons"
goal: "You will use percentages, shares and percentage change to turn numbers into clear insights."
duration_min: 15
status: "draft"
glossary:
  - en: "percentage"
    sw: "asilimia"
  - en: "share"
    sw: "sehemu"
  - en: "increase"
    sw: "ongezeko"
  - en: "decrease"
    sw: "upungufu"
  - en: "insight"
    sw: "maarifa"
---

:::video
script: video-script.md
:::

:::text
Raw numbers are hard to compare. **Percentages** make them clear.

**1. Share of a total**
> Share = part ÷ total
> M-Pesa sales: 7,115 ÷ 10,840 = 0.656 → **65.6%** (format the cell as %)

**2. Percentage change**
> Change = (new − old) ÷ old
> Maize price at Muhoroni: January 46, May 60 → (60 − 46) ÷ 46 = **+30.4%**

**3. Compare fairly**
- Compare **averages**, not totals, when groups are different sizes. (A class of 40 will usually have a bigger total than a class of 20.)
- Compare **like with like**: the same month, the same units.
:::

:::illustration
src: images/insights.webp
alt: "A young man pointing at a big gold percentage on his phone while explaining it to a farmer"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man and an older farmer standing by a maize field, the young man showing his phone with a big glowing percentage figure and a simple rising arrow (no readable words), the farmer nodding thoughtfully, golden late-afternoon light."
:::

:::text
**An insight = a finding + why it matters.**

| Just a number | An insight |
|---|---|
| "Tea: 3,090" | "Tea is the best earner: 28.5% of January sales, even though each cup is cheap, because it sells in large numbers." |
| "M-Pesa: 7,115" | "About two-thirds of sales (65.6%) are paid by M-Pesa, so a Buy Goods till could make payments easier and keep records automatically." |

**Be careful with conclusions.** One month of data shows a pattern, not a law. Say "in January" and suggest checking more months.
:::

:::tip
Round sensibly: 65.6% is fine; 65.63653% is too precise and harder to read.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "shop_sales.csv"
instructions: "Turn Mama Akinyi's numbers into insights."
tasks:
  - id: "mpesa"
    text: "What percentage of total sales were paid by M-Pesa? (1 decimal place)"
    check: "answer_equals:65.6"
  - id: "tea"
    text: "What percentage of sales came from Tea? (1 decimal place)"
    check: "answer_equals:28.5"
  - id: "insight"
    text: "Write one insight (a finding + why it matters) for Mama Akinyi."
    check: "answer_given"
:::

:::quiz
- q: "How do you calculate a share of a total?"
  options: ["Part ÷ total", "Total ÷ part", "Part − total"]
  answer: "Part ÷ total"
  why: "Then format as a percentage."
- q: "A price goes from 50 to 60. What's the percentage change?"
  options: ["+20%", "+10%", "+60%"]
  answer: "+20%"
  why: "(60 − 50) ÷ 50 = 0.2."
- q: "What makes an insight different from a number?"
  options: ["It explains why the finding matters", "It has more decimal places", "It's in a chart"]
  answer: "It explains why the finding matters"
  why: "Finding + meaning."
:::

:::tutor
M-Pesa share = 7,115 / 10,840 = 65.6%; Tea share = 3,090 / 10,840 = 28.5%. Muhoroni maize Jan 46 → May 60 = +30.4% (fictional data).
:::

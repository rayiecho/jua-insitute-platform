---
id: "pms-w05-l21"
course: "phones-money-safety"
week: 5
order: 21
title: "What digital loans really cost"
goal: "You will work out the total cost of a digital loan, compare offers, and decide when borrowing makes sense."
duration_min: 15
status: "draft"
glossary:
  - en: "loan"
    sw: "mkopo"
  - en: "interest"
    sw: "riba"
  - en: "fee"
    sw: "ada"
  - en: "repay"
    sw: "kulipa deni"
  - en: "due date"
    sw: "tarehe ya kulipa"
  - en: "debt"
    sw: "deni"
---

:::video
script: video-script.md
:::

:::text
Digital loans arrive on your phone in minutes. That's useful, but they can be **expensive**.

**The cost of a loan = everything you pay back − the amount you borrowed.**

| | Example offer |
|---|---|
| You borrow | 2,000 |
| Fee or interest for 30 days | 7.5% |
| You repay | **2,150** |
| Cost of the loan | **150** |

That may look small, but a loan **rolled over** (renewed) every month, or paid late with **penalties**, grows fast.

**Before you borrow, ask:**
1. **What is it for?** A loan for stock that you'll sell at a profit can make sense. A loan for a party usually doesn't.
2. **Can I repay it on time** from income I'm sure of?
3. **What is the total I repay**, and what happens if I'm late?
4. **Is there a cheaper option:** savings, a chama, a SACCO, or waiting a little?

**Late repayment** can lead to penalties, and to being reported to a **credit bureau** (in Kenya, often called being "listed"). That can make it harder to borrow later, even from a bank.
:::

:::illustration
src: images/loan-cost.webp
alt: "A phone showing a loan offer, with the total repayment highlighted bigger than the amount borrowed"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man looking thoughtfully at a phone screen showing a loan offer, a gold bar showing the borrowed amount and a taller amber bar showing the total to repay."
:::

:::warning
Never take a new loan to repay an old loan. That's how small debts turn into big ones.
:::

:::try
type: money-sim
mode: "loan-compare"
instructions: "Compare these example loan offers for borrowing 3,000 for 30 days. Find the total repayment and choose wisely."
start:
  country_from_profile: true
  amount: 3000
  days: 30
  offers:
    - name: "Offer A"
      fee_percent: 7.5
      late_penalty: "Extra fee if late"
      licensed: true
    - name: "Offer B"
      fee_percent: 15
      late_penalty: "Daily penalty and contacts your friends"
      licensed: false
    - name: "Chama loan"
      fee_percent: 5
      late_penalty: "Agreed with the group"
      licensed: true
tasks:
  - id: "totals"
    text: "Calculate the total repayment for each offer."
    check: "loan_totals_correct"
  - id: "cheapest"
    text: "Choose the cheapest safe option."
    check: "chose_offer:Chama loan"
  - id: "purpose"
    text: "Decide: borrowing 3,000 for stock you'll sell in 2 weeks, or for a celebration. Which makes sense?"
    check: "chose_purpose:stock"
:::

:::quiz
- q: "You borrow 2,000 and repay 2,150. What did the loan cost?"
  options: ["150", "2,150", "2,000"]
  answer: "150"
  why: "Cost = total repaid − amount borrowed."
- q: "Which loan purpose usually makes most sense?"
  options: ["Stock you'll sell at a profit", "A party", "Buying a new phone you don't need"]
  answer: "Stock you'll sell at a profit"
  why: "The loan should help you earn more than it costs."
- q: "What can happen if you repay late?"
  options: ["Penalties and being reported to a credit bureau", "Nothing ever", "The loan becomes free"]
  answer: "Penalties and being reported to a credit bureau"
  why: "This can block future borrowing."
:::

:::tutor
Loan percentages are examples, not real offers. Don't name or rank real loan apps or quote their current fees; they change and differ by country.
Encourage learners to compare total repayment, not just the 'small' fee.
:::

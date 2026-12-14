---
id: "ent-w05-l15"
course: "entrepreneurship-basics"
week: 5
order: 15
title: "Saving, borrowing wisely and avoiding debt traps"
goal: "You will plan business savings, compare borrowing options, and recognise debt traps."
duration_min: 15
status: "draft"
glossary:
  - en: "savings"
    sw: "akiba"
  - en: "loan"
    sw: "mkopo"
  - en: "interest"
    sw: "riba"
  - en: "SACCO"
    sw: "SACCO / chama cha ushirika"
  - en: "debt trap"
    sw: "mtego wa madeni"
---

:::video
script: video-script.md
:::

:::text
**Save first, borrow later.** A business with savings can survive a slow month, a broken tool or a sick week.

**Business savings goals:**
1. **Emergency fund**: enough to cover about **one month of fixed costs**.
2. **Restock fund**: so you can always buy the next batch.
3. **Growth fund**: for a new tool or product, once proven.

**Where to save:** a mobile money lock-savings product, a **chama**, a **SACCO**, or a bank account.

**When borrowing can make sense:**
- To buy stock you're **confident will sell at a profit** (you have records showing it)
- To buy a tool that **clearly increases income** more than the loan costs
- When you can **repay from business income** without stress
:::

:::illustration
src: images/chama-meeting.webp
alt: "A group of young people in a chama meeting recording savings contributions in a book"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A group of six young people sitting in a circle under a tree in a rural compound, one writing in a record book, another handing over money, all engaged and smiling, warm afternoon light."
:::

:::text
**Compare borrowing options by total cost:**

| Option | Usually | Watch out for |
|---|---|---|
| Chama / table banking | Lower cost, flexible | Group rules, trust |
| SACCO | Reasonable rates for members | Need to save first |
| Bank or microfinance | Larger amounts | Requirements, collateral |
| Digital loan apps | Fast | Often expensive; penalties and listing if late |

**Debt traps to avoid:**
- Borrowing to pay **another loan**
- Borrowing for **personal spending** using business as the excuse
- Loans with **unclear total cost**
- Borrowing **before** your idea is tested

Use the Phones, money and safety programme lessons on digital loans for more on checking lenders.
:::

:::warning
Never take a new loan to repay an old one. That's how small debts become big ones.
:::

:::try
type: money-sim
mode: "loan-compare"
instructions: "Mercy wants 10,000 to buy a second sewing machine. She expects it to add 3,000 profit a month. Compare the options (example rates)."
start:
  country_from_profile: true
  amount: 10000
  days: 90
  offers:
    - name: "Chama loan"
      fee_percent: 10
      late_penalty: "Agreed with the group"
      licensed: true
    - name: "SACCO loan"
      fee_percent: 6
      late_penalty: "Fixed penalty"
      licensed: true
    - name: "Unknown app"
      fee_percent: 45
      late_penalty: "Daily penalty and contacts your friends"
      licensed: false
tasks:
  - id: "totals"
    text: "Calculate the total repayment for each option."
    check: "loan_totals_correct"
  - id: "cheapest"
    text: "Choose the cheapest safe option."
    check: "chose_offer:SACCO loan"
  - id: "worth"
    text: "Will 3 months of extra profit (9,000) cover the cost of the SACCO loan? Answer Yes or No."
    check: "chose_purpose:yes"
:::

:::quiz
- q: "How big should an emergency fund be at first?"
  options: ["About one month of fixed costs", "Nothing", "Ten years of income"]
  answer: "About one month of fixed costs"
  why: "Enough to survive a slow month."
- q: "When can borrowing make sense?"
  options: ["For stock or tools that clearly increase profit more than the loan costs", "To pay another loan", "Before testing your idea"]
  answer: "For stock or tools that clearly increase profit more than the loan costs"
  why: "Borrow for proven profit."
- q: "Which is a debt trap?"
  options: ["Taking a new loan to repay an old one", "Saving in a chama", "Comparing total costs"]
  answer: "Taking a new loan to repay an old one"
  why: "Debts grow fast this way."
:::

:::tutor
Rates are examples. SACCO: 10,000 × 6% = 600 cost, total 10,600; the machine's extra profit (9,000 over 3 months) covers that.
Don't recommend specific lenders. If a learner shares that they're in debt trouble, respond kindly and suggest talking to the lender early and to a trusted adult, SACCO or chama.
:::

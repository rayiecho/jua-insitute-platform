---
id: "pms-w03-l09"
course: "phones-money-safety"
week: 3
order: 9
title: "Keeping records of your money"
goal: "You will read a mini statement and keep a simple record of money in and money out."
duration_min: 15
status: "draft"
glossary:
  - en: "statement"
    sw: "taarifa ya akaunti"
  - en: "money in"
    sw: "pesa iliyoingia"
  - en: "money out"
    sw: "pesa iliyotoka"
  - en: "record"
    sw: "rekodi"
---

:::video
script: video-script.md
:::

:::text
If you don't write it down, money disappears without you knowing where.

**Mini statement:** your mobile money menu can show your **recent transactions** (sometimes called a mini statement). Some services let you request a **full statement** by email or in their app.

**A simple record** (in a notebook or a sheet):

| Date | What | Money in | Money out | Balance |
|---|---|---|---|---|
| 2 Dec | Sold tomatoes | 800 | | 2,300 |
| 3 Dec | Bought seeds | | 300 | 2,000 |

At the end of the week, add up **money in** and **money out**. Which is bigger?
:::

:::tip
Keep business money and personal money apart, even in your records. Then you know if the business really makes a profit.
:::

:::try
type: money-sim
mode: "records"
instructions: "Turn a mini statement into a weekly record (example data, Kenya amounts; Rwanda learners see RWF)."
start:
  country_from_profile: true
  opening_balance: 1500
  mini_statement:
    - date: "2 Dec"
      detail: "Received from customer"
      amount: 800
    - date: "3 Dec"
      detail: "Paid for seeds"
      amount: -300
    - date: "4 Dec"
      detail: "Received from customer"
      amount: 1200
    - date: "5 Dec"
      detail: "Airtime"
      amount: -100
    - date: "6 Dec"
      detail: "Paid chama contribution"
      amount: -500
tasks:
  - id: "open"
    text: "Open the mini statement."
    check: "mini_statement_opened"
  - id: "copy"
    text: "Copy each transaction into the record table."
    check: "record_rows>=5"
  - id: "in"
    text: "Add up all the money in. (It should be 2,000.)"
    check: "answer_matches:2000"
  - id: "out"
    text: "Add up all the money out. (It should be 900.)"
    check: "answer_matches:900"
  - id: "balance"
    text: "What is the closing balance? (It should be 2,600.)"
    check: "answer_matches:2600"
:::

:::quiz
- q: "Why keep a record of your money?"
  options: ["To know where your money goes", "To make your phone faster", "Because the agent asks"]
  answer: "To know where your money goes"
  why: "Records show what you earn and spend."
- q: "You received 800 and 1,200, and spent 900. What is the difference?"
  options: ["1,100 more came in than went out", "900 more went out", "Nothing changed"]
  answer: "1,100 more came in than went out"
  why: "800 + 1,200 = 2,000; 2,000 − 900 = 1,100."
- q: "Why keep business and personal money apart?"
  options: ["To see if the business really makes a profit", "To pay more fees", "To confuse thieves"]
  answer: "To see if the business really makes a profit"
  why: "Mixing them hides the truth."
- q: "Where can you see your recent transactions?"
  options: ["The mini statement", "The camera", "The Play Store"]
  answer: "The mini statement"
  why: "My account → Mini statement."
- q: "Start 1,500, money in 2,000, money out 900. What is the closing balance?"
  options: ["2,600", "4,400", "1,400"]
  answer: "2,600"
  why: "1,500 + 2,000 − 900 = 2,600."
- q: "Which columns does a simple money record need?"
  options: ["Date, what, money in, money out, balance", "Only your name", "Colour and size"]
  answer: "Date, what, money in, money out, balance"
  why: "One line per transaction."
:::

:::tutor
Check the maths: opening 1,500 + 2,000 in − 900 out = 2,600.
Learners who did Google Workspace can keep this record in Google Sheets; others can use a notebook.
Amounts are examples.
:::

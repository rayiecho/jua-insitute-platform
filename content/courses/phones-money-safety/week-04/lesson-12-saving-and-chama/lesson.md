---
id: "pms-w04-l12"
course: "phones-money-safety"
week: 4
order: 12
title: "Saving and chama contributions on mobile"
goal: "You will plan savings with mobile money, run chama contributions openly, and understand the cost of mobile loans."
duration_min: 15
status: "draft"
glossary:
  - en: "savings"
    sw: "akiba"
  - en: "chama"
    sw: "chama"
  - en: "loan"
    sw: "mkopo"
  - en: "interest"
    sw: "riba"
  - en: "treasurer"
    sw: "mweka hazina"
---

:::video
script: video-script.md
:::

:::text
**Saving:** many mobile money services offer a **savings** account inside the menu or app. Small amounts every week add up. Set a goal, for example **school fees in January**.

**Chama contributions on mobile:**

- Members pay to **one agreed number**, ideally a group or business number, not a member's private number.
- The treasurer shares the **list of payments** with all members every month.
- Two people check the records, so no one person controls everything.

**Mobile loans:** quick loans are easy to get, but they **cost money** (fees or interest), and late payment can hurt your credit record. Before borrowing, ask: can I repay on time? What will it cost in total?
:::

:::illustration
src: images/chama-phones.webp
alt: "A chama group checking contributions together on their phones"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A cheerful women's chama group sitting together under a tree, several members holding phones and checking a shared list, the treasurer pointing to a notebook."
:::

:::tip
Borrow for things that earn money, like stock for your business. Don't borrow to repay another loan.
:::

:::try
type: money-sim
mode: "chama"
instructions: "You are the treasurer of a 5-member chama. Each member pays 1,000 a month (example)."
start:
  country_from_profile: true
  members: ["Achieng", "Mary", "Grace", "Halima", "Esther"]
  payments_received:
    Achieng: 1000
    Mary: 500
    Grace: 1000
    Halima: 0
    Esther: 1000
tasks:
  - id: "list"
    text: "Make the list of who paid this month."
    check: "contribution_list_made"
  - id: "total"
    text: "What is the total collected? (It should be 3,500.)"
    check: "answer_matches:3500"
  - id: "owed"
    text: "Who still owes, and how much? (Mary 500, Halima 1,000.)"
    check: "answer_matches:Mary 500, Halima 1000"
  - id: "share"
    text: "Share the list with all members in the chama group."
    check: "list_shared"
  - id: "loan"
    text: "A member wants a mobile loan to repay another loan. What do you advise? Choose an answer."
    check: "answer_matches:avoid"
:::

:::quiz
- q: "Where should chama members send contributions?"
  options: ["One agreed group or business number", "Any member's private number", "The agent's number"]
  answer: "One agreed group or business number"
  why: "One number keeps records clear."
- q: "What makes a chama transparent?"
  options: ["Sharing the payment list with all members", "Keeping records secret", "Only the treasurer knowing"]
  answer: "Sharing the payment list with all members"
  why: "Everyone can check the numbers."
- q: "When is a loan a better idea?"
  options: ["To buy stock that will earn money", "To repay another loan", "For a party"]
  answer: "To buy stock that will earn money"
  why: "A loan should help you earn, not trap you."
- q: "You borrow 1,000 and repay 1,100. What did the loan cost?"
  options: ["100", "1,100", "10"]
  answer: "100"
  why: "1,100 − 1,000 = 100."
- q: "Should you borrow to repay another loan?"
  options: ["No", "Yes", "Only on Fridays"]
  answer: "No"
  why: "Borrow for things that earn money."
- q: "How often should the treasurer share the payments list?"
  options: ["Every month", "Never", "Once a year"]
  answer: "Every month"
  why: "Everyone can check."
:::

:::tutor
Don't recommend specific loan products. Explain cost simply: borrowing 1,000 and repaying 1,100 means the loan cost 100.
Names and amounts are examples.
:::

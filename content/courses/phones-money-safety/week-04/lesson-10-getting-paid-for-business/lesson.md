---
id: "pms-w04-l10"
course: "phones-money-safety"
week: 4
order: 10
title: "Getting paid for your business"
goal: "You will understand business payment numbers (Till, Paybill, MoMo Pay) and check customer payments correctly."
duration_min: 15
status: "draft"
glossary:
  - en: "customer"
    sw: "mteja"
  - en: "payment"
    sw: "malipo"
  - en: "business number"
    sw: "nambari ya biashara"
  - en: "receipt"
    sw: "risiti"
---

:::video
script: video-script.md
:::

:::text
A business payment number lets customers pay you directly, without needing your personal number.

| Country | Name | What it's for |
|---|---|---|
| Kenya | **Till number** (Buy Goods) | Customers pay for goods in a shop |
| Kenya | **Paybill** (business number + account number) | Bills, like school fees or electricity |
| Rwanda | **MoMo Pay** (merchant code) | Customers pay a shop or business |

**Why use one?** No change problems, fewer fake "I've paid" claims, and every payment is recorded for you.

**To get one:** apply through your mobile money provider (in their shop or app). They usually ask for your ID and business details. Requirements and fees can change, so check with the provider.
:::

:::illustration
src: images/duka-till.webp
alt: "A shopkeeper showing a customer the business payment number on a small sign"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A smiling young shopkeeper behind a duka counter pointing to a small sign with a payment number on it, a customer paying with a phone."
:::

:::warning
A customer says "I've paid" and shows a message? **Check your own phone** for the official payment message before you hand over the goods. Fake screenshots are common.
:::

:::try
type: money-sim
mode: "business"
instructions: "You run a small duka. Check each customer's payment before giving goods (example)."
start:
  country_from_profile: true
  business_number: "123456"
  customers:
    - name: "Customer 1"
      claims: "paid 450"
      official_message_received: true
    - name: "Customer 2"
      claims: "paid 1,200, shows a screenshot"
      official_message_received: false
    - name: "Customer 3"
      claims: "paid 300"
      official_message_received: true
tasks:
  - id: "check1"
    text: "Customer 1 says they paid. Check your official messages, then give the goods."
    check: "payment_verified:Customer 1"
  - id: "check2"
    text: "Customer 2 shows a screenshot. Check your official messages. What do you do?"
    check: "goods_withheld:Customer 2"
  - id: "check3"
    text: "Check Customer 3's payment."
    check: "payment_verified:Customer 3"
:::

:::quiz
- q: "A customer shows a screenshot saying they paid. What do you do?"
  options: ["Check your own phone for the official message first", "Give the goods immediately", "Ask for their PIN"]
  answer: "Check your own phone for the official message first"
  why: "Screenshots can be faked."
- q: "What is a Paybill used for in Kenya?"
  options: ["Paying bills like school fees, with an account number", "Withdrawing cash", "Buying airtime only"]
  answer: "Paying bills like school fees, with an account number"
  why: "Paybill uses a business number plus an account number."
- q: "Why use a business payment number?"
  options: ["Payments are recorded and you avoid change problems", "It makes goods free", "It hides your sales"]
  answer: "Payments are recorded and you avoid change problems"
  why: "It also keeps business and personal money apart."
- q: "What do shops in Kenya usually use to get paid?"
  options: ["A Till number", "A personal phone number only", "A bank PIN"]
  answer: "A Till number"
  why: "Bills use a Paybill."
- q: "What do businesses in Rwanda use?"
  options: ["MoMo Pay with a merchant code", "Paybill", "Bitcoin"]
  answer: "MoMo Pay with a merchant code"
  why: "Customers pay the business directly."
- q: "When should you hand over the goods?"
  options: ["When the official message arrives on YOUR phone", "When the customer shows a screenshot", "Before they pay"]
  answer: "When the official message arrives on YOUR phone"
  why: "Screenshots can be fake."
:::

:::tutor
Kenya: Lipa na M-Pesa (Till and Paybill). Rwanda: MTN MoMo Pay; Airtel Money also offers merchant payments. Don't quote fees or registration steps as fixed; tell learners to check with the provider.
Business numbers in the simulator are examples.
:::

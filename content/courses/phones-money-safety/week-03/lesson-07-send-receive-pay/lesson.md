---
id: "pms-w03-l07"
course: "phones-money-safety"
week: 3
order: 7
title: "Send, receive and pay"
goal: "You will send money, pay for goods and check every confirmation message carefully."
duration_min: 15
status: "draft"
glossary:
  - en: "send money"
    sw: "tuma pesa"
  - en: "receive"
    sw: "pokea"
  - en: "balance"
    sw: "salio"
  - en: "transaction code"
    sw: "msimbo wa muamala"
  - en: "confirm"
    sw: "thibitisha"
---

:::video
script: video-script.md
:::

:::text
**Mobile money** lets you send, receive and pay with your phone: **M-Pesa** in Kenya, **MTN MoMo** or **Airtel Money** in Rwanda.

**To send money (the steps are similar on every service):**

1. Open the mobile money menu or app.
2. Choose **Send money**.
3. Enter the **phone number**, then the **amount**.
4. **Check the name** that appears. Is it the right person?
5. Enter your **PIN** (secretly), then confirm.

**Always check the confirmation SMS:** it shows the **transaction code**, the amount, the name, the date and your new **balance**. Keep it as proof.
:::

:::illustration
src: images/sending-money.webp
alt: "A woman at a market stall checking a mobile money confirmation on her phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A woman at a colourful village market stall checking a confirmation message on her phone with a satisfied smile, a customer waving goodbye."
:::

:::warning
Check the **name** before you enter your PIN. Money sent to the wrong number is hard to get back.
:::

:::tip
Check how much a transaction will cost before you send. Some amounts cost more to send or withdraw than others.
:::

:::try
type: money-sim
mode: "send"
instructions: "Send money to your sister and check the confirmation (example amounts)."
start:
  country_from_profile: true
  balance:
    KE: 2500
    RW: 25000
  contacts:
    - name: "Achieng Otieno"
      number: "07XX XXX 101"
    - name: "Unknown"
      number: "07XX XXX 909"
tasks:
  - id: "send"
    text: "Send KSh 500 (Kenya) or RWF 5,000 (Rwanda) to Achieng Otieno."
    check: "money_sent_to:Achieng Otieno"
  - id: "name"
    text: "Before entering the PIN, check the name on the screen matches."
    check: "name_checked"
  - id: "confirm"
    text: "Open the confirmation SMS and type the transaction code into the answer box."
    check: "answer_matches:transaction_code"
  - id: "balance"
    text: "What is your new balance? Type it."
    check: "answer_matches:new_balance"
:::

:::quiz
- q: "What should you check before entering your PIN?"
  options: ["The name of the person receiving", "The weather", "The time"]
  answer: "The name of the person receiving"
  why: "The name confirms you're sending to the right person."
- q: "What proves your payment went through?"
  options: ["The confirmation SMS with a transaction code", "A screenshot of the amount you typed", "The other person saying thanks"]
  answer: "The confirmation SMS with a transaction code"
  why: "Keep it as proof."
- q: "Who may see you type your PIN?"
  options: ["Nobody", "The agent", "A friend helping you"]
  answer: "Nobody"
  why: "Cover the screen. Your PIN is only for you."
- q: "In the money menu, what do you choose to pay someone?"
  options: ["Send money", "Buy airtime", "My account"]
  answer: "Send money"
  why: "Then enter the number and the amount."
- q: "What should you do before you send?"
  options: ["Check how much the transaction costs", "Switch off the phone", "Tell a stranger your PIN"]
  answer: "Check how much the transaction costs"
  why: "Some amounts cost more than others."
- q: "What is the confirmation message good for?"
  options: ["Proof of payment", "Nothing", "Getting free airtime"]
  answer: "Proof of payment"
  why: "It has the code, amount, name and balance."
:::

:::tutor
Country examples: Kenya, M-Pesa in KSh; Rwanda, MTN MoMo or Airtel Money in RWF. The simulator uses the country from the starting test.
Don't quote exact transaction fees; they change. Teach learners to check the tariff before sending.
Numbers and names are invented.
:::

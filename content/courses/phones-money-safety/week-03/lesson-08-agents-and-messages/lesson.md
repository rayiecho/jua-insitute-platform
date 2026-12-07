---
id: "pms-w03-l08"
course: "phones-money-safety"
week: 3
order: 8
title: "Agents and transaction messages"
goal: "You will deposit and withdraw safely at an agent and tell a real transaction message from a fake one."
duration_min: 15
status: "draft"
glossary:
  - en: "agent"
    sw: "wakala"
  - en: "deposit"
    sw: "weka pesa"
  - en: "withdraw"
    sw: "toa pesa"
  - en: "fake"
    sw: "bandia"
---

:::video
script: video-script.md
:::

:::text
A mobile money **agent** turns cash into mobile money (**deposit**) and mobile money into cash (**withdraw**).

**At the agent:**

- **Deposit:** give the cash and your number. **Wait for the official SMS** before you leave.
- **Withdraw:** start the withdrawal on **your own phone** with the agent's number, and enter your PIN yourself. Count the cash before you leave.
- **Never** give the agent your PIN or your phone to type it.

**Real or fake message?** Real transaction messages come from the **official sender name** (for example "MPESA" or "MoMo"), not from an ordinary phone number. Fake ones often come from a normal number and ask you to send money back.
:::

:::illustration
src: images/agent.webp
alt: "A mobile money agent kiosk with a customer counting cash"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small, brightly painted mobile money agent kiosk in a village centre, a young customer carefully counting cash at the window, the agent smiling."
:::

:::warning
If a message about money comes from an ordinary phone number, it is not from your mobile money service. Check your real balance before doing anything.
:::

:::try
type: money-sim
mode: "agent"
instructions: "Do a safe withdrawal, then spot the real and fake messages."
start:
  country_from_profile: true
  balance:
    KE: 3000
    RW: 30000
  agent_number: "123456"
tasks:
  - id: "withdraw"
    text: "Withdraw KSh 1,000 (Kenya) or RWF 10,000 (Rwanda) using the agent number, on your own phone."
    check: "withdrawal_done"
  - id: "count"
    text: "Count the cash before leaving: tap Count cash."
    check: "cash_counted"
  - id: "spot"
    text: "Two messages arrived. Mark which is real and which is fake."
    check: "messages_classified_correctly"
messages:
  - from: "MPESA / MoMo (official)"
    text: "Confirmed. You have received money. New balance shown."
    answer: "real"
  - from: "07XX XXX 455"
    text: "Confirmed. You have received 2,000. Please send it back, I sent by mistake."
    answer: "fake"
:::

:::quiz
- q: "At the agent, who types your PIN?"
  options: ["You, on your own phone", "The agent", "Anyone in the queue"]
  answer: "You, on your own phone"
  why: "Never hand over your PIN or let someone type it."
- q: "A 'received money' message comes from a normal phone number. What is it?"
  options: ["Probably fake", "Definitely real", "A message from the bank"]
  answer: "Probably fake"
  why: "Real messages come from the official sender."
- q: "When should you leave after a deposit?"
  options: ["After you get the official confirmation SMS", "As soon as you hand over the cash", "Before counting"]
  answer: "After you get the official confirmation SMS"
  why: "The SMS proves the money arrived."
- q: "What is a deposit at an agent?"
  options: ["Turning cash into mobile money", "Turning mobile money into cash", "Buying airtime"]
  answer: "Turning cash into mobile money"
  why: "A withdrawal is the other way."
- q: "What do you do before leaving the agent with cash?"
  options: ["Count it", "Give back half", "Take a photo of the agent"]
  answer: "Count it"
  why: "Count before you leave."
- q: "Not sure a message is real? What do you check?"
  options: ["Your real balance in the menu", "The weather", "Your photos"]
  answer: "Your real balance in the menu"
  why: "If the money isn't there, the message was fake."
:::

:::tutor
Show what the official sender name looks like on learners' own phones (Kenya: MPESA; Rwanda: MoMo or the operator name).
Agent numbers and messages are examples.
:::

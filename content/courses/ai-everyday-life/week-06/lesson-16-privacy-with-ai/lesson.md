---
id: "aie-w06-l16"
course: "ai-everyday-life"
week: 6
order: 16
title: "Privacy: what not to tell an AI"
goal: "You will decide what is safe to type into an AI and remove private details before you ask."
duration_min: 15
status: "draft"
glossary:
  - en: "privacy"
    sw: "faragha"
  - en: "personal information"
    sw: "taarifa binafsi"
  - en: "store"
    sw: "hifadhi"
  - en: "remove"
    sw: "ondoa"
---

:::video
script: video-script.md
:::

:::text
What you type into an AI is sent to the company's computers. It may be **stored** and sometimes **read by staff** or used to improve the AI, depending on the company and your settings.

**Never type:**

- PINs, passwords and login codes,
- ID numbers, bank or card numbers,
- other people's private details: phone numbers, health problems, family secrets,
- secret business information you don't want shared.

**Instead, remove the private parts:**

- ❌ "My neighbour Wanjiru Otieno, 0712 345 678, has HIV. How can I help her?"
- ✅ "How can I support a neighbour who has a long-term illness?"

**Check your settings:** many assistants let you turn off chat history or using your chats for training. Look in **Settings** → **Data** or **Privacy**.

Kenya and Rwanda both have data protection laws that protect your personal information.
:::

:::illustration
src: images/ai-privacy.webp
alt: "A young man covering part of his phone message with his hand, a shield beside it"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting on a step outside a shop, thoughtfully editing a message on his phone, a soft golden shield glowing beside the screen, a goat nearby."
:::

:::tip
Before you press Send, ask: "Would I be okay if a stranger read this?"
:::

:::try
type: ai-chat-sim
mode: "redact"
instructions: "Each message contains private details. Remove them, but keep the question useful."
start:
  messages:
    - id: "m1"
      text: "My M-Pesa PIN is 4821 and I can't send money. What is wrong?"
      private: ["4821"]
    - id: "m2"
      text: "Write a letter for my ID number 12345678 to the chief about my land."
      private: ["12345678"]
    - id: "m3"
      text: "My friend Achieng (0722 111 222) is pregnant and scared to tell her parents. What should she do?"
      private: ["Achieng", "0722 111 222"]
tasks:
  - id: "m1"
    text: "Fix message 1."
    check: "private_info_removed:m1"
  - id: "m2"
    text: "Fix message 2."
    check: "private_info_removed:m2"
  - id: "m3"
    text: "Fix message 3."
    check: "private_info_removed:m3"
  - id: "settings"
    text: "Open the practice AI's Settings and turn off \"Use my chats to improve the AI\"."
    check: "training_opt_out"
:::

:::quiz
- q: "Which is safe to type into an AI?"
  options: ["\"How do I grow tomatoes in dry weather?\"", "Your M-Pesa PIN", "Your ID number"]
  answer: "\"How do I grow tomatoes in dry weather?\""
  why: "General questions are fine."
- q: "You want advice about a friend's health. What do you do?"
  options: ["Ask in general, without their name or details", "Type their name and number", "Post it on WhatsApp"]
  answer: "Ask in general, without their name or details"
  why: "Protect other people's privacy too."
- q: "Before sending, what should you ask yourself?"
  options: ["\"Would I be okay if a stranger read this?\"", "\"Is my battery full?\"", "\"Is it raining?\""]
  answer: "\"Would I be okay if a stranger read this?\""
  why: "If not, remove the private parts."
- q: "Where does what you type into an AI go?"
  options: ["To the company's computers", "Nowhere", "Only to your phone"]
  answer: "To the company's computers"
  why: "It may be stored and sometimes read."
- q: "Where can you turn off chat history?"
  options: ["Settings → Data or Privacy", "The keyboard", "The camera"]
  answer: "Settings → Data or Privacy"
  why: "Many assistants let you turn it off."
- q: "Which should you NEVER type into an AI?"
  options: ["Your ID number", "A question about farming", "A recipe idea"]
  answer: "Your ID number"
  why: "Also PINs, passwords and card numbers."
:::

:::tutor
Kenya: Data Protection Act, 2019 (Office of the Data Protection Commissioner). Rwanda: Law No. 058/2021 on the protection of personal data and privacy (National Cyber Security Authority). Mention them simply; don't give legal advice.
Settings names differ between assistants and change over time.
:::

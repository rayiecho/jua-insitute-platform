---
id: "aie-w04-l11"
course: "ai-everyday-life"
week: 4
order: 11
title: "AI for your small business"
goal: "You will use AI to brainstorm business ideas, write adverts, and reply to customers politely."
duration_min: 15
status: "draft"
glossary:
  - en: "business idea"
    sw: "wazo la biashara"
  - en: "advert"
    sw: "tangazo"
  - en: "customer"
    sw: "mteja"
  - en: "complaint"
    sw: "malalamiko"
---

:::video
script: video-script.md
:::

:::text
AI can be like a business friend who's always ready to brainstorm.

**Brainstorm:** "I have 5,000 shillings and live near a busy matatu stage in Muhoroni. Give me 5 small business ideas, with what I'd need to start each."

**Adverts:** "Write a WhatsApp status advert for my tailoring shop. School uniforms repaired in 1 day. Friendly, under 40 words." Ask for **Swahili** or **Dholuo** versions too.

**Customer replies:** "A customer complained that her uniform was late. Write a polite reply that apologises and offers a 10% discount next time."

**Remember:**

- **You** know your village and customers best. Judge the ideas yourself.
- Don't promise anything in an advert that you can't deliver.
- Talk to real customers before spending money on a new idea.
:::

:::illustration
src: images/small-biz.webp
alt: "A tailor using her phone to write an advert in her small shop"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A cheerful tailor in her small roadside shop with a sewing machine and colourful school uniforms hanging, typing on her phone, a customer waiting at the door."
:::

:::tip
Ask the AI for 3 different versions of an advert, then pick the best parts of each.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Help Akinyi grow her tailoring shop with the practice AI (example)."
start:
  context_card: "Akinyi runs a tailoring shop in Muhoroni. She repairs school uniforms in 1 day and sells new ones. A customer complained her uniform was 2 days late."
tasks:
  - id: "ideas"
    text: "Ask for 3 ideas to get more customers in January (school opening)."
    check: "message_sent"
  - id: "advert"
    text: "Ask for a WhatsApp advert under 40 words, then a Swahili version."
    check: "language_used:sw"
  - id: "reply"
    text: "Ask for a polite reply to the customer who complained."
    check: "message_sent>=3"
  - id: "judge"
    text: "Which idea would really work in Muhoroni? Type it and say why."
    check: "answer_given"
:::

:::quiz
- q: "Who knows your customers best?"
  options: ["You", "The AI", "A stranger online"]
  answer: "You"
  why: "Use AI's ideas, but judge them yourself."
- q: "What should you NOT put in an advert?"
  options: ["A promise you can't keep", "Your price", "Your location"]
  answer: "A promise you can't keep"
  why: "Customers trust honest adverts."
- q: "Before spending money on a new idea, what should you do?"
  options: ["Talk to real customers", "Just start", "Ask AI only"]
  answer: "Talk to real customers"
  why: "Real people tell you if they'd buy."
- q: "How can you get a better advert from AI?"
  options: ["Ask for 3 versions and pick the best parts", "Accept the first one", "Ask for 100 words of capitals"]
  answer: "Ask for 3 versions and pick the best parts"
  why: "Choose what fits your customers."
- q: "A customer complains. How can AI help?"
  options: ["Write a polite reply that apologises", "Write a rude reply", "Block the customer"]
  answer: "Write a polite reply that apologises"
  why: "A polite reply keeps customers coming back."
- q: "Which details help AI give you good business ideas?"
  options: ["How much money you have and where you live", "Your favourite colour", "Your PIN"]
  answer: "How much money you have and where you live"
  why: "Real details give ideas that fit."
:::

:::tutor
Business names and amounts are examples. Encourage learners to test ideas cheaply before investing.
:::

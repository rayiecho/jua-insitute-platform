---
id: "en1-w04-l12"
course: "english-level-1"
week: 4
order: 12
title: "Food and shopping"
goal: "You will name foods, use some and any, and buy things politely with \"I'd like...\"."
duration_min: 15
status: "draft"
glossary:
  - en: "food"
    rw: "ibiryo"
    sw: "chakula"
  - en: "water"
    rw: "amazi"
    sw: "maji"
  - en: "bread"
    rw: "umugati"
    sw: "mkate"
  - en: "vegetables"
    rw: "imboga"
    sw: "mboga"
  - en: "market"
    rw: "isoko"
    sw: "soko"
---

:::video
script: video-script.md
:::

:::text
**Foods:** rice, beans, bananas, plantain (matoke), potatoes, cassava, maize flour, bread, eggs, milk, tea, meat, chicken, fish, tomatoes, onions, avocados, vegetables, fruit, juice.

**Countable or not?**

- **Countable** (you can count them): an egg, two eggs, a banana, three tomatoes.
- **Uncountable** (you can't count them): rice, milk, water, bread, meat, tea. Not "two rices"! Say **a kilo of** rice, **a litre of** milk, **a loaf of** bread, **a cup of** tea.

**some / any:**

- **some** in positive sentences: I need **some** tomatoes.
- **any** in negatives and questions: We don't have **any** milk. Do you have **any** eggs?

**Buying politely:**

- **I'd like** (I would like) two kilos of rice, please.
- **Can I have** a bottle of water, please?
- **How much is that altogether?** → That's 3,500 francs.
- **Here you are.** → **Thank you!**
:::

:::illustration
src: images/shopping.webp
alt: "A young man buying food at a small shop, the shopkeeper smiling"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at the counter of a small, well-stocked shop buying a bag of rice and eggs, the friendly shopkeeper handing him a bag, shelves of goods without readable labels behind."
:::

:::tip
"I'd like" is more polite than "I want". Use it in shops, restaurants and online orders.
:::

:::try
type: speak-sim
mode: "dialogue"
instructions: "Role-play: you're at a shop. The AI tutor is the shopkeeper. Buy 2 kilos of rice, 6 eggs and a bottle of water. Ask the total."
script: ["Good morning! Can I help you?", "Anything else?", "Is that everything?", "That's 4,200 francs altogether. (Kenya: 520 shillings.)"]
tasks:
  - id: "order"
    text: "Order all 3 items politely."
    check: "dialogue_completed"
  - id: "polite"
    text: "Use \"I'd like\" or \"Can I have\" at least once."
    check: "phrase_used:I'd like|Can I have"
:::

:::try
type: sentence-builder
mode: "fill"
instructions: "Read each shopping sentence and tap the word that completes it: some or any, and the right word for an amount, like a loaf or bottles. Get at least 4 of the 5 right to finish."
items:
  - text: "I need ___ tomatoes for the stew."
    options: ["some", "any"]
    answer: "some"
  - text: "Do you have ___ milk?"
    options: ["any", "some"]
    answer: "any"
  - text: "Can I have a ___ of bread, please?"
    options: ["loaf", "kilo"]
    answer: "loaf"
  - text: "We don't have ___ rice."
    options: ["any", "some"]
    answer: "any"
  - text: "I'd like two ___ of water."
    options: ["bottles", "waters"]
    answer: "bottles"
tasks:
  - id: "fill"
    text: "Complete all 5."
    check: "sentences_correct>=4"
:::

:::quiz
- q: "Which is correct?"
  options: ["two kilos of rice", "two rices", "two rice"]
  answer: "two kilos of rice"
  why: "Rice is uncountable."
- q: "Complete: \"Do you have ___ eggs?\""
  options: ["any", "some", "a"]
  answer: "any"
  why: "Questions use any."
- q: "Which is more polite in a shop?"
  options: ["I'd like a bottle of water, please.", "Give me water.", "Water!"]
  answer: "I'd like a bottle of water, please."
  why: "I'd like... please is polite."
- q: "Which can you count?"
  options: ["eggs", "rice", "milk"]
  answer: "eggs"
  why: "An egg, two eggs. Rice and milk can't be counted."
- q: "Complete: \"a ___ of bread\""
  options: ["loaf", "litre", "kilo"]
  answer: "loaf"
  why: "A loaf of bread, a litre of milk, a kilo of rice."
- q: "Complete: \"I need ___ tomatoes.\""
  options: ["some", "any", "a"]
  answer: "some"
  why: "Some in positive sentences; any in questions and negatives."
:::

:::tutor
Prices are examples; use francs for Rwanda and shillings for Kenya. Plantain is called matoke in Kenya and Uganda; in Rwanda, ibitoki.
:::

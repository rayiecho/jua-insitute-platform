---
id: "en1-w02-l04"
course: "english-level-1"
week: 2
order: 4
title: "Numbers and prices"
goal: "You will say numbers from 0 to 1,000,000, ask about prices, and understand prices you hear."
duration_min: 15
status: "draft"
glossary:
  - en: "number"
    rw: "umubare"
    sw: "nambari"
  - en: "price"
    rw: "igiciro"
    sw: "bei"
  - en: "how much"
    rw: "angahe"
    sw: "ngapi / bei gani"
  - en: "cheap"
    rw: "bihendutse"
    sw: "rahisi"
  - en: "expensive"
    rw: "bihenze"
    sw: "ghali"
---

:::video
script: video-script.md
:::

:::text
**Tricky numbers:**

| 13 **thir-TEEN** | 30 **THIR-ty** |
|---|---|
| 14 four-**TEEN** | 40 **FOR-ty** (no "u") |
| 15 fif-**TEEN** | 50 **FIF-ty** |

-teen numbers have the stress at the **end**; -ty numbers at the **start**.

**Big numbers:**

- 100 = a/one **hundred**
- 250 = two hundred **and** fifty
- 1,000 = a/one **thousand**
- 4,500 = four thousand five hundred
- 1,000,000 = a/one **million**

**Prices:**

- **How much is** this bag? → **It's** three thousand francs.
- **How much are** the tomatoes? → **They're** fifty shillings a kilo.
- That's **cheap**! / That's too **expensive**. Can you **reduce** it?

Rwanda: **francs** (RWF). Kenya: **shillings** (KSh).
:::

:::illustration
src: images/market-prices.webp
alt: "A busy market stall where a customer asks a seller the price of tomatoes"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A colourful vegetable stall at a busy East African market, a young customer pointing at a pile of tomatoes and a friendly seller answering, baskets of avocados and bananas around them."
:::

:::tip
Listen carefully for -teen and -ty. 15 and 50 can sound similar, so ask again if you're not sure.
:::

:::try
type: listen-sim
mode: "numbers"
instructions: "Listen and choose the number you hear."
items:
  - audio_text: "Thirteen"
    q: "Which number?"
    options: ["13", "30"]
    answer: "13"
  - audio_text: "Fifty"
    q: "Which number?"
    options: ["15", "50"]
    answer: "50"
  - audio_text: "It's two thousand five hundred francs."
    q: "How much?"
    options: ["2,500", "2,050", "25,000"]
    answer: "2,500"
  - audio_text: "The bag of rice is one thousand eight hundred shillings."
    q: "How much is the rice?"
    options: ["1,800", "800", "18,000"]
    answer: "1,800"
  - audio_text: "They're forty shillings each."
    q: "How much each?"
    options: ["40", "14", "4"]
    answer: "40"
tasks:
  - id: "listen"
    text: "Answer all 5."
    check: "listening_correct>=4"
:::

:::try
type: word-match
instructions: "Match each number to its words."
pairs:
  - ["17", "seventeen"]
  - ["70", "seventy"]
  - ["300", "three hundred"]
  - ["4,500", "four thousand five hundred"]
  - ["1,000,000", "one million"]
tasks:
  - id: "match"
    text: "Match all 5 pairs."
    check: "pairs_matched"
:::

:::quiz
- q: "How do you spell 40?"
  options: ["forty", "fourty", "fourteen"]
  answer: "forty"
  why: "No u in forty."
- q: "You want to know the price of one bag. You ask:"
  options: ["How much is this bag?", "How much are this bag?", "How many is this bag?"]
  answer: "How much is this bag?"
  why: "One thing: How much is...?"
- q: "What is 350 in words?"
  options: ["three hundred and fifty", "thirty-five", "three thousand fifty"]
  answer: "three hundred and fifty"
  why: "Hundreds: add and before the last part."
- q: "Where is the stress in \"thirteen\"?"
  options: ["At the end: thir-TEEN", "At the start: THIR-teen", "Nowhere"]
  answer: "At the end: thir-TEEN"
  why: "Thirty has the stress at the start: THIR-ty."
- q: "You ask about tomatoes (more than one). You say:"
  options: ["How much are the tomatoes?", "How much is the tomatoes?", "How many is tomatoes?"]
  answer: "How much are the tomatoes?"
  why: "Use are for more than one."
- q: "The price is too high. What can you ask?"
  options: ["Can you reduce it?", "Give me now!", "Why you expensive?"]
  answer: "Can you reduce it?"
  why: "A polite way to ask for a lower price."
:::

:::tutor
Use the learner's currency from the starting test. Drill -teen / -ty pairs with exaggerated stress.
:::

---
id: "aie-w04-l12"
course: "ai-everyday-life"
week: 4
order: 12
title: "Numbers with AI: check the maths"
goal: "You will use AI to set up calculations and records, and check every number yourself."
duration_min: 15
status: "draft"
glossary:
  - en: "calculate"
    sw: "kokotoa"
  - en: "profit"
    sw: "faida"
  - en: "cost"
    sw: "gharama"
  - en: "total"
    sw: "jumla"
---

:::video
script: video-script.md
:::

:::text
AI can help you **set up** calculations: profit, prices, a sales record table. But AI chat tools **can make maths mistakes**, especially with long lists of numbers.

**Good uses:**

- "How do I calculate profit on one tray of eggs? Show me the steps."
- "Make a table to record daily sales: date, item, quantity, price, total."
- "If I buy a 90 kg bag of maize for 4,500 and sell at 70 a kilo, what's my profit? Show your working."

**Always check:**

- Use a **calculator** or a spreadsheet for the final numbers.
- Read the **working**: does each step make sense?
- If something looks too good, it's probably wrong.
:::

:::illustration
src: images/check-maths.webp
alt: "A shopkeeper checking an AI's numbers with a calculator"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young shopkeeper at a counter with a calculator in one hand and a phone in the other, comparing numbers, sacks of maize behind him, a small gold tick floating above."
:::

:::warning
Never send money or set prices just because an AI did the maths. Check it first.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "The practice AI answered a profit question. Check its maths (example numbers)."
start:
  question: "I buy a 90 kg bag of maize for 4,500 and sell it all at 70 a kilo. What is my profit?"
  ai_answer: "You sell 90 kg × 70 = 6,400. Profit = 6,400 − 4,500 = 1,900."
tasks:
  - id: "calc"
    text: "Use the calculator: what is 90 × 70?"
    check: "answer_matches:6300"
  - id: "error"
    text: "Tap the step where the AI made a mistake."
    check: "error_found:sales_total"
  - id: "profit"
    text: "What is the real profit?"
    check: "answer_matches:1800"
  - id: "tell"
    text: "Tell the AI about its mistake and ask it to correct the answer."
    check: "follow_up_sent:fix"
:::

:::quiz
- q: "Can AI chat tools make maths mistakes?"
  options: ["Yes, so check with a calculator", "No, never", "Only on Mondays"]
  answer: "Yes, so check with a calculator"
  why: "Always check numbers that matter."
- q: "What is 90 × 70?"
  options: ["6,300", "6,400", "1,900"]
  answer: "6,300"
  why: "So the profit is 6,300 − 4,500 = 1,800."
- q: "Why ask the AI to \"show your working\"?"
  options: ["So you can check each step", "To make it longer", "To use more data"]
  answer: "So you can check each step"
  why: "Mistakes are easier to spot."
- q: "What should you use for the final numbers?"
  options: ["A calculator or a spreadsheet", "Only the AI", "A guess"]
  answer: "A calculator or a spreadsheet"
  why: "AI can make maths mistakes."
- q: "An answer looks too good to be true. What is likely?"
  options: ["It's probably wrong: check it", "It's definitely right", "It's a prize"]
  answer: "It's probably wrong: check it"
  why: "Check each step."
- q: "AI did the maths for your prices. What do you do before using them?"
  options: ["Check the maths first", "Set the prices right away", "Send money"]
  answer: "Check the maths first"
  why: "Never act on AI maths without checking."
:::

:::tutor
The AI answer in the simulator contains a deliberate error (90 × 70 = 6,400 instead of 6,300). Prices are examples.
:::

---
id: "aie-w02-l05"
course: "ai-everyday-life"
week: 2
order: 5
title: "Improving answers with follow-ups"
goal: "You will use follow-up messages to make an answer shorter, simpler, or more useful."
duration_min: 15
status: "draft"
glossary:
  - en: "follow-up"
    sw: "swali la ziada"
  - en: "shorter"
    sw: "fupi zaidi"
  - en: "simpler"
    sw: "rahisi zaidi"
  - en: "example"
    sw: "mfano"
---

:::video
script: video-script.md
:::

:::text
The first answer isn't the end. Keep talking to the AI, like a conversation.

**Useful follow-ups:**

- "Make it **shorter**." / "Explain it in **3 sentences**."
- "Explain it **more simply**, like I'm 12."
- "Give me an **example** from a Kenyan village."
- "Put it in a **table**." / "Make it a **list** of steps."
- "Change the tone to **more formal**."
- "That's wrong: the price is 60, not 50. **Fix it**."

The AI remembers what you said earlier **in the same chat**, so you don't have to repeat everything.
:::

:::illustration
src: images/follow-up.webp
alt: "A learner and an AI in a back-and-forth chat, bubbles going both ways"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman on a bench smiling at her phone as speech bubbles go back and forth like a friendly conversation, small arrows circling between them."
:::

:::tip
Not happy with an answer? Say exactly what to change. "Better" is vague; "shorter, with one example" is clear.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Ask the practice AI to explain something, then improve the answer with follow-ups."
start:
  first_prompt: "Explain how interest on a loan works."
tasks:
  - id: "ask"
    text: "Send the first prompt: \"Explain how interest on a loan works.\""
    check: "message_sent"
  - id: "short"
    text: "Ask for a shorter answer."
    check: "follow_up_sent:shorter"
  - id: "example"
    text: "Ask for an example with real numbers from a small business."
    check: "follow_up_sent:example"
  - id: "format"
    text: "Ask it to put the answer as a list of steps or a table."
    check: "follow_up_sent:format"
:::

:::quiz
- q: "The answer is too long. What do you type?"
  options: ["\"Make it shorter, 3 sentences\"", "Nothing, give up", "\"Again\""]
  answer: "\"Make it shorter, 3 sentences\""
  why: "Say exactly what to change."
- q: "Does the AI remember earlier messages in the same chat?"
  options: ["Yes, in the same chat", "No, never", "Only on weekends"]
  answer: "Yes, in the same chat"
  why: "So you don't need to repeat everything."
- q: "The AI used the wrong price. What do you do?"
  options: ["Tell it the right price and ask it to fix it", "Use the wrong price", "Delete the app"]
  answer: "Tell it the right price and ask it to fix it"
  why: "You can correct the AI."
- q: "The answer is too hard to understand. What do you type?"
  options: ["Explain it more simply, like I'm 12", "Make it longer", "Delete"]
  answer: "Explain it more simply, like I'm 12"
  why: "Ask for simpler words."
- q: "Which follow-up is clearest?"
  options: ["Shorter, with one example", "Better", "Again"]
  answer: "Shorter, with one example"
  why: "Say exactly what to change."
- q: "How do you get steps you can follow?"
  options: ["Make it a list of steps", "Make it a poem", "Use capital letters"]
  answer: "Make it a list of steps"
  why: "Lists and tables organise answers."
:::

:::tutor
The checker recognises follow-up types (shorter, simpler, example, format, tone, fix). Accept any reasonable wording.
:::

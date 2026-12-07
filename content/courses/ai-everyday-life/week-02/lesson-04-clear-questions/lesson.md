---
id: "aie-w02-l04"
course: "ai-everyday-life"
week: 2
order: 4
title: "Asking clear questions"
goal: "You will write clear prompts using task, context and format, and see how they improve answers."
duration_min: 15
status: "draft"
glossary:
  - en: "prompt"
    sw: "ombi / swali kwa AI"
  - en: "task"
    sw: "kazi"
  - en: "context"
    sw: "muktadha"
  - en: "format"
    sw: "mpangilio"
  - en: "tone"
    sw: "sauti / mtindo"
---

:::video
script: video-script.md
:::

:::text
What you type to an AI is called a **prompt**. A clear prompt gets a better answer.

**Use the TCF recipe:**

| Part | Means | Example |
|---|---|---|
| **T**ask | What do you want? | "Write a WhatsApp advert" |
| **C**ontext | Who, where, what details? | "for my tomato stall in Ogwedhi, 50 shillings a kilo, fresh every morning" |
| **F**ormat | How should it look? | "3 short lines, friendly tone, with one emoji" |

**Weak prompt:** "advert"

**Strong prompt:** "Write a WhatsApp advert for my tomato stall in Ogwedhi. Tomatoes are 50 shillings a kilo and fresh every morning. Make it 3 short lines, friendly, with one emoji."

You can also give the AI a **role**: "You are a patient maths teacher..."
:::

:::illustration
src: images/clear-prompt.webp
alt: "A young man writing a careful question on his phone, ideas glowing above"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting on a stool outside a small shop, typing thoughtfully on his phone, three small glowing shapes above him suggesting a list, a target and a page."
:::

:::tip
If you would explain it to a person, explain it to the AI. It can't read your mind.
:::

:::try
type: ai-chat-sim
mode: "prompt-coach"
instructions: "Turn a weak prompt into a strong one. The coach shows which parts you included."
start:
  weak_prompt: "letter"
tasks:
  - id: "weak"
    text: "Send the weak prompt \"letter\" and look at the answer."
    check: "message_sent"
  - id: "task"
    text: "Now write a better prompt. Include the task (what kind of letter)."
    check: "prompt_has:task"
  - id: "context"
    text: "Add context: who it's for and why (for example, a letter to the chief asking for a meeting about the water point)."
    check: "prompt_has:context"
  - id: "format"
    text: "Add the format: how long, and what tone."
    check: "prompt_has:format"
  - id: "compare"
    text: "Which answer was better? Choose one."
    check: "answer_matches:strong"
:::

:::quiz
- q: "What is a prompt?"
  options: ["What you type to the AI", "The AI's answer", "Your password"]
  answer: "What you type to the AI"
  why: "A clear prompt gets a better answer."
- q: "In TCF, what does C stand for?"
  options: ["Context", "Cost", "Copy"]
  answer: "Context"
  why: "Task, Context, Format."
- q: "Which is the strongest prompt?"
  options: ["\"Explain fractions to a 10-year-old using sharing chapati, in 5 short steps\"", "\"Fractions\"", "\"Maths\""]
  answer: "\"Explain fractions to a 10-year-old using sharing chapati, in 5 short steps\""
  why: "It has a task, context and format."
- q: "In TCF, what does F stand for?"
  options: ["Format: how it should look", "Friend", "Fast"]
  answer: "Format: how it should look"
  why: "Task, Context, Format."
- q: "What is a \"role\" in a prompt?"
  options: ["Telling the AI who to be, e.g. \"You are a patient maths teacher\"", "A kind of bread", "The length of the answer"]
  answer: "Telling the AI who to be, e.g. \"You are a patient maths teacher\""
  why: "A role shapes how the AI answers."
- q: "Why does \"advert\" alone give a weak answer?"
  options: ["The AI has to guess everything", "The word is too long", "AI doesn't know adverts"]
  answer: "The AI has to guess everything"
  why: "The AI can't read your mind: give details."
:::

:::tutor
The prompt coach checks for task, context and format using Jua's tutor model and shows a simple ✓ for each.
Encourage learners to use local details: names of places, prices, real situations.
:::

---
id: "aie-w03-l07"
course: "ai-everyday-life"
week: 3
order: 7
title: "Learning with AI (not cheating)"
goal: "You will use AI as a tutor to understand topics, practise, and check your own work honestly."
duration_min: 15
status: "draft"
glossary:
  - en: "tutor"
    sw: "mwalimu wa ziada"
  - en: "homework"
    sw: "kazi ya nyumbani"
  - en: "cheat"
    sw: "danganya / kuiba mtihani"
  - en: "practise"
    sw: "fanya mazoezi"
---

:::video
script: video-script.md
:::

:::text
AI can be a patient tutor, any time. Use it to **learn**, not to do the work for you.

**Good ways to learn with AI:**

- "Explain **long division** step by step, with an example."
- "**Quiz me** with 5 questions on the parts of a plant. Wait for my answers."
- "I wrote this answer. **What did I get wrong?** Don't rewrite it, just tell me."
- "Explain this English word and use it in 3 sentences."

**Not okay:** asking AI to write your homework or exam answers and handing them in as yours. You learn nothing, and many schools and colleges treat it as cheating.

**Rule:** follow your school's rules about AI. If you're not sure, **ask your teacher**.
:::

:::illustration
src: images/ai-tutor.webp
alt: "A boy studying with an AI on a tablet at home, notebook open"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A boy of about fourteen at a wooden table at home in the evening, writing in a notebook while looking at a tablet, a small lamp glowing, his younger sister watching."
:::

:::tip
Try the "quiz me" prompt before exams. Answering questions is one of the best ways to remember.
:::

:::try
type: ai-chat-sim
mode: "tutor"
instructions: "Use the practice AI as a tutor for a topic you're learning."
tasks:
  - id: "explain"
    text: "Ask the AI to explain a topic step by step with an example."
    check: "message_sent"
  - id: "quiz"
    text: "Ask the AI to quiz you with 3 questions, and answer them yourself."
    check: "quiz_me_used"
  - id: "feedback"
    text: "Write a short answer yourself, then ask the AI what you got wrong without rewriting it."
    check: "feedback_requested"
  - id: "honest"
    text: "Which use is honest? Choose one."
    check: "answer_matches:explain"
:::

:::quiz
- q: "Which is an honest way to use AI for school?"
  options: ["Ask it to explain the topic, then write your own answer", "Ask it to write your homework to hand in", "Copy its answer in the exam"]
  answer: "Ask it to explain the topic, then write your own answer"
  why: "Learn with it, don't cheat with it."
- q: "What does \"Quiz me with 5 questions\" do?"
  options: ["Helps you practise and remember", "Cheats for you", "Deletes your notes"]
  answer: "Helps you practise and remember"
  why: "Answering questions helps memory."
- q: "You're not sure if AI is allowed for an assignment. What do you do?"
  options: ["Ask your teacher", "Use it secretly", "Ignore the assignment"]
  answer: "Ask your teacher"
  why: "Rules differ between schools."
- q: "You wrote an answer. Which prompt helps you learn most?"
  options: ["What did I get wrong? Don't rewrite it.", "Write it again for me.", "Make it perfect."]
  answer: "What did I get wrong? Don't rewrite it."
  why: "You fix it yourself, so you learn."
- q: "Why is handing in AI's answer as yours a problem?"
  options: ["You learn nothing, and it is often cheating", "It is too short", "Teachers like it"]
  answer: "You learn nothing, and it is often cheating"
  why: "Use AI to learn, not to do the work."
- q: "Which is a good way to remember before exams?"
  options: ["Ask AI to quiz you, and answer the questions", "Read the answers once", "Skip studying"]
  answer: "Ask AI to quiz you, and answer the questions"
  why: "Answering questions helps you remember."
:::

:::tutor
Model honest use: you, the Jua tutor, should explain and ask questions, not hand over finished answers for graded work.
:::

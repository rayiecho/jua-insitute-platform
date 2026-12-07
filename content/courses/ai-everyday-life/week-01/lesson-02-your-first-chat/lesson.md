---
id: "aie-w01-l02"
course: "ai-everyday-life"
week: 1
order: 2
title: "Your first chat with an AI"
goal: "You will open an AI assistant, ask a question, read the answer, and start a new chat."
duration_min: 15
status: "draft"
glossary:
  - en: "chat"
    sw: "mazungumzo"
  - en: "type"
    sw: "andika"
  - en: "send"
    sw: "tuma"
  - en: "answer"
    sw: "jibu"
  - en: "new chat"
    sw: "mazungumzo mapya"
---

:::video
script: video-script.md
:::

:::text
Most AI assistants look like a chat app.

**How to start:**

1. Open the AI **app** or **website** (for example, chatgpt.com, gemini.google.com or claude.ai). Many need you to sign in with your Google account or email.
2. Find the **message box** at the bottom. It often says "Ask anything" or "Message".
3. **Type** your question and tap **Send** (the arrow).
4. **Read** the answer. It may take a few seconds to appear.
5. Want to talk about something new? Tap **New chat** so the AI doesn't mix topics.

**Data:** AI chats use data, but text chats use much less than videos. Voice and photos use more.

**Free and paid:** most assistants have a **free** version, with limits. You don't need to pay to learn.
:::

:::illustration
src: images/first-chat.webp
alt: "A learner at the hub typing her first question to an AI on a computer"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A teenage girl at a computer in a small rural learning hub, typing carefully, a facilitator smiling beside her, the screen showing simple chat bubbles without readable text."
:::

:::tip
Start with something you already know a little about. That way you can judge if the answer is good.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Have your first chat with the practice AI."
start:
  assistant_name: "Jua Practice AI"
tasks:
  - id: "send"
    text: "Type a question about something you're curious about, and send it."
    check: "message_sent"
  - id: "read"
    text: "Read the answer. Then answer: did it help? (Yes, Partly or No.)"
    check: "answer_given"
  - id: "new"
    text: "Start a new chat."
    check: "new_chat_started"
  - id: "second"
    text: "Ask a different question in the new chat."
    check: "message_sent>=2"
:::

:::quiz
- q: "Where do you type your question?"
  options: ["In the message box at the bottom", "In the phone's settings", "In the calculator"]
  answer: "In the message box at the bottom"
  why: "Then tap Send."
- q: "Why start a new chat for a new topic?"
  options: ["So the AI doesn't mix topics", "To delete your phone's data", "To pay less tax"]
  answer: "So the AI doesn't mix topics"
  why: "A fresh chat gives cleaner answers."
- q: "Do you need to pay to start learning with AI?"
  options: ["No, most have a free version with limits", "Yes, always", "Only with cash"]
  answer: "No, most have a free version with limits"
  why: "Free versions are enough to learn."
- q: "What do you tap after typing your question?"
  options: ["Send (the arrow)", "New chat", "Settings"]
  answer: "Send (the arrow)"
  why: "The answer appears in a few seconds."
- q: "Which uses the least data?"
  options: ["Text chats", "Voice chats", "Sending photos"]
  answer: "Text chats"
  why: "Voice and photos use more data."
- q: "What is a good first question to ask an AI?"
  options: ["Something you already know a little about", "Your bank PIN", "Something nobody could check"]
  answer: "Something you already know a little about"
  why: "Then you can judge if the answer is good."
:::

:::tutor
The practice AI is Jua's own tutor model in a safe chat box, so learners can practise without accounts.
Website addresses and sign-in steps change; check before teaching. Never ask learners to share their passwords to set up an account.
:::

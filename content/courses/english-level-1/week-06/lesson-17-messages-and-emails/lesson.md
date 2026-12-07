---
id: "en1-w06-l17"
course: "english-level-1"
week: 6
order: 17
title: "Short messages and emails"
goal: "You will write a clear short email and a polite WhatsApp message in English."
duration_min: 15
status: "draft"
glossary:
  - en: "email"
    rw: "imeyili"
    sw: "barua pepe"
  - en: "subject"
    rw: "insanganyamatsiko"
    sw: "kichwa / mada"
  - en: "message"
    rw: "ubutumwa"
    sw: "ujumbe"
  - en: "reply"
    rw: "gusubiza"
    sw: "jibu"
---

:::video
script: video-script.md
:::

:::text
**A short email has 5 parts:**

1. **Subject:** a few words: *Question about the English class*
2. **Greeting:** *Dear Ms Uwase,* (formal) / *Hi Eric,* (friendly)
3. **Message:** 2 to 4 short sentences. Say why you're writing first.
4. **Closing:** *Thank you.* / *Best regards,* / *Kind regards,* (formal) / *Thanks!* (friendly)
5. **Your name**

**Example:**

> **Subject:** Question about Monday's class
>
> Dear Ms Uwase,
>
> I'm a student in your Level 1 English class. I can't come on Monday because I have a family event. Could you send me the homework, please?
>
> Thank you.
> Kind regards,
> Eric Mugisha

**WhatsApp messages:** short and polite. *Hi Aline! Are you free at 5 for our study call? 😊*

**Don't:** write in CAPITAL LETTERS (it looks like shouting), or use too many short forms like "u" and "pls" in formal emails.
:::

:::illustration
src: images/email.webp
alt: "A young man writing an email on his laptop at home in the evening"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at a small table at home in the evening, typing an email on a laptop, a cup of tea beside him, a soft lamp glowing, a notebook open with a short list."
:::

:::tip
Read your email out loud before you send it. You'll often catch mistakes.
:::

:::try
type: email-sim
mode: "write"
instructions: "Write an email to your English teacher (example address: teacher@example.com). You can't come to the class on Friday. Ask for the homework."
start:
  to: "teacher@example.com"
tasks:
  - id: "subject"
    text: "Write a clear subject."
    check: "email_has:subject"
  - id: "greeting"
    text: "Start with a polite greeting."
    check: "email_has:greeting"
  - id: "reason"
    text: "Say why you're writing, and make a polite request with \"Could you...?\"."
    check: "phrase_used:Could you"
  - id: "closing"
    text: "Close with a polite ending and your name."
    check: "email_has:closing"
  - id: "send"
    text: "Send it. The AI tutor gives feedback."
    check: "email_sent"
:::

:::quiz
- q: "Which is a good email subject?"
  options: ["Question about Monday's class", "hello", "PLEASE READ NOW!!!"]
  answer: "Question about Monday's class"
  why: "Clear and short."
- q: "Which greeting is formal?"
  options: ["Dear Ms Uwase,", "Hey!", "Yo Uwase"]
  answer: "Dear Ms Uwase,"
  why: "Use Dear + title + name."
- q: "Why not write in CAPITAL LETTERS?"
  options: ["It looks like shouting", "It's too slow", "It uses more data"]
  answer: "It looks like shouting"
  why: "Use normal letters."
- q: "How many parts does a short email have?"
  options: ["Five: subject, greeting, message, closing, name", "One", "Ten"]
  answer: "Five: subject, greeting, message, closing, name"
  why: "Keep each part short."
- q: "Which closing is good for a formal email?"
  options: ["Kind regards,", "Bye bye!!!", "u know"]
  answer: "Kind regards,"
  why: "Then your name."
- q: "What should come first in the message?"
  options: ["Why you are writing", "Your life story", "Your phone's model"]
  answer: "Why you are writing"
  why: "Then 2 to 4 short sentences."
:::

:::tutor
The email-sim is Jua's existing pretend email app. Give feedback on structure and politeness first, then grammar.
:::

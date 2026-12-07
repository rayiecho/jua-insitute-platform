---
id: "gws-w09-l25"
course: "google-workspace"
week: 9
order: 25
title: "Your first form"
goal: "You will make a Google Form with short-answer and multiple-choice questions, and make some questions required."
duration_min: 15
status: "draft"
glossary:
  - en: "form"
    sw: "fomu"
  - en: "question"
    sw: "swali"
  - en: "survey"
    sw: "utafiti"
  - en: "required"
    sw: "lazima"
  - en: "multiple choice"
    sw: "chaguo nyingi"
---

:::video
script: video-script.md
:::

:::text
**Google Forms** collects answers from many people, for example a youth group survey or event registration. It counts the answers for you.

**To start:** in Drive, **New** → **Google Forms** → **Blank form**. Type a **title** and a short **description**.

**Question types:**

- **Short answer:** people type a few words, like their name.
- **Multiple choice:** people pick one option, like **Football**, **Tree planting** or **Drama**.

Click **+** to add a question. Turn on **Required** for questions everyone must answer.
:::

:::illustration
src: images/survey-phones.webp
alt: "Young people in a village filling a survey on their phones"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Young people sitting on a low wall in a village centre filling in a survey on their phones, laughing, a football at their feet, late afternoon light."
:::

:::tip
Ask only what you need, in short, clear questions. Long forms don't get finished.
:::

:::warning
Don't ask for private details like ID numbers or M-Pesa PINs. Never.
:::

:::try
type: forms-sim
instructions: "Make a short survey for the Ogwedhi Youth Group (example)."
start:
  form: null
tasks:
  - id: "title"
    text: "Create a form called Youth Group Survey 2027."
    check: "form_title:Youth Group Survey 2027"
  - id: "name"
    text: "Add a Short answer question: Your first name."
    check: "has_type:short_answer"
  - id: "activity"
    text: "Add a Multiple choice question: Which activity do you like most? with Football, Tree planting, Drama, Clean-up days."
    check: "has_type:multiple_choice"
  - id: "day"
    text: "Add a Multiple choice question: Which day suits you best? with Saturday, Sunday."
    check: "question_count>=3"
  - id: "required"
    text: "Make the activity question Required."
    check: "required_count>=1"
:::

:::quiz
- q: "Which question type lets people pick one option from a list?"
  options: ["Multiple choice", "Short answer", "Title"]
  answer: "Multiple choice"
  why: "Multiple choice shows a list of options."
- q: "What does Required mean?"
  options: ["People must answer before sending", "The question is hidden", "The form is deleted"]
  answer: "People must answer before sending"
  why: "Required questions can't be skipped."
- q: "Which question should you NOT ask in a form?"
  options: ["What is your M-Pesa PIN?", "Which day suits you best?", "Your first name"]
  answer: "What is your M-Pesa PIN?"
  why: "Never ask for PINs, passwords or ID numbers."
- q: "What is Google Forms for?"
  options: ["Collecting answers from many people", "Writing a CV", "Doing sums"]
  answer: "Collecting answers from many people"
  why: "Like registration or surveys."
- q: "Which question type is best for a phone number?"
  options: ["Short answer", "Paragraph", "Multiple choice"]
  answer: "Short answer"
  why: "Paragraph is for longer text."
- q: "Which question type lets people choose more than one option?"
  options: ["Checkboxes", "Multiple choice", "Short answer"]
  answer: "Checkboxes"
  why: "Multiple choice allows only one."
:::

:::tutor
Encourage learners to think about who will fill the form and why, before writing questions.
Show how to change the question type with the menu on the right of each question.
The youth group and activities are examples.
:::

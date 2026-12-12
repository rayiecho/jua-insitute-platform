---
id: "gws-w06-m3"
course: "google-workspace"
week: 6
order: 20
title: "Making and sharing a Google Form"
goal: "You will build a clear Google Form and share it so the right people can answer it."
duration_min: 25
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
  - en: "preview"
    sw: "hakiki"
  - en: "responses"
    sw: "majibu"
  - en: "summary"
    sw: "muhtasari"
  - en: "link"
    sw: "kiungo"
---

:::video
script: video-script.md
:::

:::text
**Part 1: Your first form**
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

:::text
**Part 2: Sharing a form and reading answers**
:::

:::text
**Before you share, preview.** Click the **eye** (Preview) at the top. You see the form as others will. Try it yourself.

**To share:** click **Send** → click the **link** icon → tick **Shorten URL** → **Copy**. Paste the link into WhatsApp, email or an SMS.

**To read the answers:** click the **Responses** tab. The **Summary** shows charts for each question, like how many people chose Football.
:::

:::tip
Share the link with a short message: who you are, why you ask, and how long it takes, for example **"2 minutes, 3 questions"**.
:::

:::try
type: forms-sim
mode: "responses"
instructions: "Share the youth survey and read the answers (example responses)."
start:
  form: "Youth Group Survey 2027"
  responses:
    - ["Kevin", "Football", "Saturday"]
    - ["Atieno", "Tree planting", "Saturday"]
    - ["Brian", "Football", "Sunday"]
    - ["Esther", "Drama", "Saturday"]
    - ["Moses", "Football", "Saturday"]
    - ["Joy", "Clean-up days", "Sunday"]
tasks:
  - id: "preview"
    text: "Preview the form with the eye button."
    check: "form_previewed"
  - id: "link"
    text: "Click Send, choose the link, shorten it and copy it."
    check: "link_copied"
  - id: "summary"
    text: "Open Responses and look at the Summary."
    check: "responses_viewed"
  - id: "answer"
    text: "Which activity is most popular, and which day? (Football, Saturday.)"
    check: "answer_given:Football,Saturday"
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
- q: "Why preview a form before sharing?"
  options: ["To see it as others will and catch mistakes", "To delete answers", "To change your password"]
  answer: "To see it as others will and catch mistakes"
  why: "Preview lets you test your own form."
- q: "Where do you see how many people chose each option?"
  options: ["Responses, Summary", "File, Download", "Insert, Table"]
  answer: "Responses, Summary"
  why: "The Summary shows a chart for each question."
:::

:::tutor
Encourage learners to think about who will fill the form and why, before writing questions.
Show how to change the question type with the menu on the right of each question.
The youth group and activities are examples.

Learners may expect answers to appear in their email. Show the Responses tab.
Point out the number of responses at the top of the Responses tab.
Names and answers are examples.
:::

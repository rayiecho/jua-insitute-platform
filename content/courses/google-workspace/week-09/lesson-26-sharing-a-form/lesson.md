---
id: "gws-w09-l26"
course: "google-workspace"
week: 9
order: 26
title: "Sharing a form and reading answers"
goal: "You will preview a form, share its link and read the summary of the responses."
duration_min: 15
status: "draft"
glossary:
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
- q: "Why preview a form before sharing?"
  options: ["To see it as others will and catch mistakes", "To delete answers", "To change your password"]
  answer: "To see it as others will and catch mistakes"
  why: "Preview lets you test your own form."
- q: "Where do you see how many people chose each option?"
  options: ["Responses, Summary", "File, Download", "Insert, Table"]
  answer: "Responses, Summary"
  why: "The Summary shows a chart for each question."
- q: "6 people answered. 3 chose Football. What share is that?"
  options: ["Half", "All of them", "None"]
  answer: "Half"
  why: "3 out of 6 is half."
- q: "How do you share a form?"
  options: ["Click Send and copy the link", "Print it", "Email the Drive folder"]
  answer: "Click Send and copy the link"
  why: "Share the link on WhatsApp or email."
- q: "Where do you see the answers?"
  options: ["The Responses tab", "The Trash", "Calendar"]
  answer: "The Responses tab"
  why: "It shows a summary and each answer."
- q: "6 people answered, 2 chose Netball. What share is that?"
  options: ["One third", "Half", "All"]
  answer: "One third"
  why: "2 out of 6 = 1/3."
:::

:::tutor
Learners may expect answers to appear in their email. Show the Responses tab.
Point out the number of responses at the top of the Responses tab.
Names and answers are examples.
:::

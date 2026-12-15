---
id: "da2-w03-l07"
course: "data-collection-visualisation"
week: 3
order: 7
title: "Building a survey in Google Forms"
goal: "You will build a short survey in Google Forms with the right question types and send the answers to Google Sheets."
duration_min: 15
status: "draft"
glossary:
  - en: "form"
    sw: "fomu"
  - en: "required"
    sw: "lazima"
  - en: "section"
    sw: "sehemu"
  - en: "response"
    sw: "jibu"
  - en: "link"
    sw: "kiungo"
---

:::video
script: video-script.md
:::

:::text
**Google Forms** is free and works on phones. Answers flow straight into **Google Sheets**, ready to analyse.

**Build a form:**
1. Go to **forms.google.com** (in your phone's browser) and tap **+ Blank**.
2. Add a **title** and a short **description** with your consent information (from Lesson 3).
3. Add questions with the **right type**: Multiple choice (one answer), Checkboxes (many), Dropdown, Short answer, Paragraph, Linear scale, Date.
4. Mark important questions **Required**.
5. Use **sections** to group questions, and **"Go to section based on answer"** to skip questions that don't apply (e.g. skip phone questions if "No smartphone").

**Response validation** (on short answers) stops mistakes, like age must be a number between 16 and 30. You learned this idea in Level 1.
:::

:::illustration
src: images/google-forms.webp
alt: "A young man building a survey form on his phone with a preview of question cards"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man sitting on the steps of a community hall, building a survey on his phone with colourful question cards stacked on screen (no readable text), a notebook of draft questions beside him, afternoon light."
:::

:::text
**Connect to Sheets:** in the **Responses** tab, tap **Link to Sheets**. Every new answer appears as a new row.

**Share the form:** tap **Send** to get a link for WhatsApp or SMS.

**Limits of online forms:** they need **internet** and usually a **smartphone**. For people without phones, or areas with poor network, you can **interview people in person and fill in the form yourself**, or use an offline tool like KoboToolbox (next lesson).
:::

:::tip
Preview your form (the eye icon) and fill it in yourself 3 times with different answers before sending it to anyone.
:::

:::try
type: form-sim
mode: "build"
instructions: "Build a 6-question survey: 'Youth and digital skills'. Include consent text, and at least 4 different question types."
tasks:
  - id: "consent"
    text: "Add a description with consent information (voluntary, private, how long)."
    check: "description_contains:voluntary"
  - id: "questions"
    text: "Add 6 questions."
    check: "question_count>=6"
  - id: "types"
    text: "Use at least 4 different question types."
    check: "question_types>=4"
  - id: "required"
    text: "Make at least 3 questions required."
    check: "required_count>=3"
  - id: "skip"
    text: "Add a skip rule: if 'Do you own a smartphone?' = No, skip the phone-use questions."
    check: "branching_added"
:::

:::quiz
- q: "Where do Google Forms answers go for analysis?"
  options: ["Into a linked Google Sheet", "Into your SMS inbox", "Nowhere"]
  answer: "Into a linked Google Sheet"
  why: "Link it in the Responses tab."
- q: "Which question type lets people choose several answers?"
  options: ["Checkboxes", "Multiple choice", "Linear scale"]
  answer: "Checkboxes"
  why: "Multiple choice allows only one."
- q: "What's a limit of online forms?"
  options: ["They need internet and usually a smartphone", "They can't have more than 2 questions", "They're very expensive"]
  answer: "They need internet and usually a smartphone"
  why: "Plan for people without phones."
:::

:::tutor
Google Forms menus change; describe features by purpose. Learners can build in the simulator if they can't access Forms.
:::

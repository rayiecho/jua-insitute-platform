---
id: "da2-w08-l22"
course: "data-collection-visualisation"
week: 8
order: 22
title: "Capstone part 1: design and pilot your survey"
goal: "You will design a survey on a real community question, get feedback, and pilot it."
duration_min: 15
status: "draft"
type: "capstone"
glossary:
  - en: "capstone"
    sw: "mradi wa mwisho"
  - en: "design"
    sw: "kubuni"
  - en: "pilot"
    sw: "majaribio ya awali"
  - en: "approval"
    sw: "idhini"
  - en: "plan"
    sw: "mpango"
---

:::video
script: video-script.md
:::

:::text
Your capstone: **run your own small survey of at least 30 people**, from question to dashboard.

**Step 1: Choose a real question** that matters to someone (a youth group, school, church, chama, business or Jua itself). Examples:
- "How do young people in my village spend on mobile data, and what would they pay for training?"
- "What do customers of our local market want more of?"
- "How do students at my school get to school, and how long does it take?"

**Avoid sensitive topics** (health, abuse, politics, detailed income) for this capstone.

**Step 2: Plan:**
- Research question and 4–6 indicators
- Who (population), how many (30+), how you'll choose them (sampling)
- Tool: Google Forms or KoboToolbox
:::

:::illustration
src: images/capstone-survey-design.webp
alt: "A young learner designing a survey with a youth group leader, sticky notes and a phone on the table"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small community office with a young learner and a youth group leader sitting together, colourful sticky notes with question marks on the table, a phone showing a survey form, both engaged and smiling."
:::

:::text
**Step 3: Build the survey** (8–15 questions):
- Consent text at the top
- Mostly closed questions, 1–2 open
- Skip logic where needed
- Response validation

**Step 4: Pilot with 3–5 people**, fix problems, and note changes.

**Step 5: Submit for facilitator approval** before collecting real data.
:::

:::warning
Don't start collecting until your facilitator approves your survey. This protects respondents and makes sure your questions are ethical and clear.
:::

:::try
type: submission
instructions: "Submit your survey plan and pilot results for approval."
fields:
  - id: "question"
    label: "Research question, who it helps, and 4–6 indicators"
    kind: "long_text"
    required: true
  - id: "sampling"
    label: "Population, sample size (30+), and how you'll choose people"
    kind: "long_text"
    required: true
  - id: "form"
    label: "Link to your survey (Google Forms or KoboToolbox)"
    kind: "link_or_upload"
    required: true
  - id: "pilot"
    label: "Pilot results: what you changed and why"
    kind: "long_text"
    required: true
tasks:
  - id: "submit"
    text: "Submit for approval."
    check: "submission_done"
:::

:::quiz
- q: "What must happen before you collect real data?"
  options: ["Facilitator approval of your survey", "Nothing", "Publishing the results"]
  answer: "Facilitator approval of your survey"
  why: "Approval protects respondents."
- q: "Which topic suits this capstone?"
  options: ["How young people spend on mobile data", "People's detailed health histories", "Who people voted for"]
  answer: "How young people spend on mobile data"
  why: "Avoid sensitive topics."
:::

:::tutor
Facilitators approve plans for ethics (consent, no sensitive topics, no minors without permission), clarity and feasibility.
:::

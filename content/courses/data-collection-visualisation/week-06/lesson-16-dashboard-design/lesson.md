---
id: "da2-w06-l16"
course: "data-collection-visualisation"
week: 6
order: 16
title: "Dashboard design principles"
goal: "You will plan a one-screen dashboard that answers a few key questions at a glance."
duration_min: 15
status: "draft"
glossary:
  - en: "dashboard"
    sw: "dashibodi"
  - en: "KPI"
    sw: "kiashiria kikuu"
  - en: "layout"
    sw: "mpangilio"
  - en: "audience"
    sw: "hadhira"
  - en: "filter"
    sw: "kichujio"
---

:::video
script: video-script.md
:::

:::text
A **dashboard** shows the most important numbers and charts **on one screen**, so a manager can understand the situation in **under a minute**.

**Plan before you build:**
1. **Audience**: who will use it? (a project manager, a county officer, a business owner)
2. **Questions**: the 3–5 things they need to know
3. **KPIs**: the key numbers (e.g. total respondents, % who would join, average data spend)
4. **Charts**: one chart per question (Level 1, Week 6 rules)

**A good layout:**
- **Top row**: 3–4 big KPI numbers (scorecards)
- **Middle**: the main chart (the most important question)
- **Bottom**: 1–2 supporting charts or a small table
- **Filters** (optional): village, gender, date
:::

:::illustration
src: images/dashboard-plan.webp
alt: "A hand-drawn dashboard sketch on paper next to a laptop showing the finished dashboard"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A desk with a paper sketch of a dashboard layout (boxes for big numbers on top, a chart in the middle), beside a laptop showing a clean dashboard with gold scorecards and simple charts (no readable text), a young analyst's hand holding a pencil."
:::

:::text
**Design rules:**
- **Less is more**: 4–6 elements, not 15.
- **Biggest and top-left** = most important.
- **Consistent colours**: one main colour (Jua gold), one highlight colour.
- **Clear titles** that say the finding: "55% would join a digital skills course", not just "Course interest".
- **Date and source** at the bottom: "Youth survey, 40 respondents, Dec 2026 (fictional)".

**Sketch on paper first.** It takes 5 minutes and saves hours.
:::

:::tip
Ask your audience: "What would you check first every week?" Put that top-left.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Plan a dashboard for a youth group leader using the youth survey: audience, 3–5 questions, KPIs, charts and layout. Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 60
  max_words: 200
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write your dashboard plan."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Is my dashboard focused enough, and does each chart answer a question?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve it yourself."
    check: "draft_revised"
  - id: "sketch"
    text: "Sketch the layout on paper and upload a photo (optional)."
    check: "optional_upload"
:::

:::quiz
- q: "What is a dashboard for?"
  options: ["Understanding key numbers on one screen quickly", "Storing raw data", "Writing long reports"]
  answer: "Understanding key numbers on one screen quickly"
  why: "Under a minute."
- q: "What usually goes in the top row?"
  options: ["3–4 big KPI numbers", "The raw data", "The source note"]
  answer: "3–4 big KPI numbers"
  why: "Key numbers first."
- q: "Which chart title is better?"
  options: ["55% would join a digital skills course", "Chart 1", "Data"]
  answer: "55% would join a digital skills course"
  why: "Titles should state the finding."
:::

:::tutor
22 of 40 = 55% would join (fictional). In feedback_only mode, never rewrite the plan.
:::

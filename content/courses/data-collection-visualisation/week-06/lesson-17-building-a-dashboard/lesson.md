---
id: "da2-w06-l17"
course: "data-collection-visualisation"
week: 6
order: 17
title: "Building a dashboard"
goal: "You will build a simple dashboard in Google Sheets (on a phone) or Looker Studio (on a computer)."
duration_min: 15
status: "draft"
glossary:
  - en: "scorecard"
    sw: "kadi ya alama"
  - en: "connect"
    sw: "kuunganisha"
  - en: "update"
    sw: "kusasisha"
  - en: "layout"
    sw: "mpangilio"
  - en: "share"
    sw: "kushiriki"
---

:::video
script: video-script.md
:::

:::text
**Option A: Google Sheets dashboard (works on phones)**
1. Create a new tab called **Dashboard**.
2. Add **big KPI cells** with formulas pointing to your data:
   - Total respondents: =COUNTA(Data!A2:A41)
   - % would join: =COUNTIF(Data!H2:H41,"Yes")/COUNTA(Data!A2:A41)
3. Make KPI numbers **large and bold**, with a label above each.
4. Add **charts** from your pivot tables (Week 5).
5. Arrange them following your sketch. Hide gridlines (View → Gridlines) for a clean look.

**Option B: Looker Studio (free, best on a computer)**
- Connect it to your Google Sheet, add **scorecards**, charts and **filter controls** (e.g. by village).
- Share a link; it updates when the sheet updates.
:::

:::illustration
src: images/dashboard-build.webp
alt: "A young analyst showing a finished dashboard with big gold numbers and charts to a youth group leader"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A community centre with a young analyst holding a tablet showing a clean dashboard with three big gold number tiles and two simple charts (no readable text), a youth group leader leaning in with interest, bright daylight."
:::

:::text
**Check your dashboard:**
- Does each KPI and chart answer one of your planned questions?
- Can someone understand it **without you explaining**?
- Are the numbers **correct**? (Cross-check one or two with your pivot tables.)
- Is there a **date and source**?

**Share it safely:** dashboards should show summaries, not individual people's answers.
:::

:::tip
Ask someone who has never seen your data to look at your dashboard for 30 seconds and tell you the main message. If they can't, simplify.
:::

:::try
type: sheet-sim
mode: "tasks"
dataset: "youth_survey_responses.csv"
instructions: "Build a youth survey dashboard in a Dashboard tab."
tasks:
  - id: "kpi1"
    text: "KPI: total respondents (formula)."
    check: "tab_exists:Dashboard;answer_equals:40"
  - id: "kpi2"
    text: "KPI: % who would join (formula, formatted as %)."
    check: "answer_equals:55"
  - id: "kpi3"
    text: "KPI: % who own a smartphone."
    check: "answer_equals:70"
  - id: "chart"
    text: "Add a bar chart of % Yes by village, sorted largest to smallest."
    check: "chart_created:bar"
  - id: "source"
    text: "Add a source line with sample size and 'fictional data'."
    check: "cell_contains_text:40"
:::

:::quiz
- q: "What formula gives the % who would join?"
  options: ["=COUNTIF(H2:H41,\"Yes\")/COUNTA(A2:A41)", "=SUM(H2:H41)", "=MAX(A2:A41)"]
  answer: "=COUNTIF(H2:H41,\"Yes\")/COUNTA(A2:A41)"
  why: "Count Yes, divide by total."
- q: "What's a good test of a dashboard?"
  options: ["Someone new understands the main message in 30 seconds", "It has 20 charts", "It uses many colours"]
  answer: "Someone new understands the main message in 30 seconds"
  why: "Clarity wins."
- q: "What should a shared dashboard show?"
  options: ["Summaries, not individual people's answers", "Everyone's phone numbers", "Raw personal data"]
  answer: "Summaries, not individual people's answers"
  why: "Protect privacy."
:::

:::tutor
Fictional data: 40 respondents; 55% would join; 70% own smartphones. Looker Studio is optional and works best on a computer at the hub.
:::

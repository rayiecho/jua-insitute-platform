---
id: "da2-w07-l19"
course: "data-collection-visualisation"
week: 7
order: 19
title: "Writing a short data report"
goal: "You will write a clear 2-page data report with method, findings, limits and recommendations."
duration_min: 15
status: "draft"
glossary:
  - en: "report"
    sw: "ripoti"
  - en: "method"
    sw: "mbinu"
  - en: "findings"
    sw: "matokeo"
  - en: "limitations"
    sw: "mapungufu"
  - en: "recommendation"
    sw: "pendekezo"
---

:::video
script: video-script.md
:::

:::text
Organisations often need a **short written report** they can file, share and act on. Keep it to **2 pages**.

**The structure:**
1. **Title and date**: "Youth Digital Skills Survey: Muhoroni Sub-county, December 2026"
2. **Summary (3–4 lines)**: the most important finding and recommendation, so a busy reader can stop here.
3. **Background**: why the survey was done, and the research question.
4. **Method**: who, how many, how chosen, when, which tool.
5. **Findings**: 3–5 findings, each with a number and a chart or table.
6. **Limitations**: sample size, who might be missing, possible errors.
7. **Recommendations**: 2–4 clear actions, linked to the findings.
8. **Annex** (optional): the questionnaire and data dictionary.
:::

:::illustration
src: images/data-report.webp
alt: "A neat two-page report with a chart and bullet points lying on a desk next to a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A wooden desk with a printed two-page report showing a title area, a small bar chart and neat bullet lines (no readable text), a phone and a cup of tea beside it, soft daylight from a window."
:::

:::text
**Writing tips:**
- **Short sentences**, plain language, no jargon.
- **Numbers with context**: "55% (22 of 40)".
- **One idea per paragraph.**
- **Headings** so readers can skim.
- **Charts with titles** that state the finding.

**Use Google Docs** (from the Google Workspace programme) and insert charts from Sheets, so they update if the data changes.
:::

:::tip
Write the Summary last. Once you've written everything else, you'll know the most important message.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Write the Summary, Method and Limitations sections (150–300 words) for a report on the youth survey (40 respondents, 4 villages, fictional data). Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 150
  max_words: 300
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write the three sections."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Is my method clear enough for someone to judge the results?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve it yourself."
    check: "draft_revised"
:::

:::quiz
- q: "Which section lets a busy reader understand the main point quickly?"
  options: ["Summary", "Annex", "Method"]
  answer: "Summary"
  why: "3–4 lines at the top."
- q: "What belongs in the Method section?"
  options: ["Who, how many, how chosen, when, which tool", "Your opinions", "Only charts"]
  answer: "Who, how many, how chosen, when, which tool"
  why: "So readers can judge reliability."
- q: "Why include limitations?"
  options: ["So readers know how far to trust the results", "To fill space", "Reports don't need them"]
  answer: "So readers know how far to trust the results"
  why: "Honesty is professional."
:::

:::tutor
In feedback_only mode, never rewrite. Check that method details (sample size, selection, dates, tool) are present.
:::

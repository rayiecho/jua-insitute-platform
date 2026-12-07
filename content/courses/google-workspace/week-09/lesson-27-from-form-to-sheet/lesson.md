---
id: "gws-w09-l27"
course: "google-workspace"
week: 9
order: 27
title: "From form to sheet"
goal: "You will send form responses to Google Sheets and count them with formulas you already know."
duration_min: 15
status: "draft"
glossary:
  - en: "link to sheets"
    sw: "unganisha na Sheets"
  - en: "timestamp"
    sw: "muhuri wa muda"
  - en: "count"
    sw: "hesabu"
---

:::video
script: video-script.md
:::

:::text
Forms can send every answer into a **Google Sheet**, one row per person. Then you can sort, filter and make charts, like in week 5 and 6.

**To link:** in the **Responses** tab, click **Link to Sheets** (the green icon) → **Create a new spreadsheet** → **Create**.

The sheet has a **Timestamp** column (when each person answered), then one column for each question. **New answers appear by themselves.**
:::

:::tip
Don't type in the response sheet's answer columns. Add your own work in a new column or a new tab.
:::

:::try
type: forms-sim
mode: "link-sheets"
instructions: "Send the youth survey answers to Sheets and count them (example responses)."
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
  - id: "link"
    text: "In Responses, click Link to Sheets and create a new spreadsheet."
    check: "responses_linked_to_sheet"
  - id: "sort"
    text: "In the sheet, sort the activity column A to Z."
    uses: "sheets-sim"
    check: "sorted_by:C asc"
  - id: "count"
    text: "In F1 type Total answers and in G1 count them with =COUNTA(B2:B7)"
    uses: "sheets-sim"
    check: "cell_equals:G1=6"
:::

:::quiz
- q: "Where is the Link to Sheets button?"
  options: ["In the Responses tab", "In Gmail", "In Calendar"]
  answer: "In the Responses tab"
  why: "The green Sheets icon is in Responses."
- q: "What is the Timestamp column?"
  options: ["When each person answered", "Their phone number", "A password"]
  answer: "When each person answered"
  why: "Forms adds the date and time of each answer."
- q: "Someone answers the form tomorrow. What happens in the sheet?"
  options: ["A new row appears by itself", "Nothing", "The sheet is deleted"]
  answer: "A new row appears by itself"
  why: "Linked sheets update automatically."
- q: "Why link a form to a sheet?"
  options: ["So all answers appear in rows you can sort and count", "To delete the answers", "To change the questions"]
  answer: "So all answers appear in rows you can sort and count"
  why: "Each answer becomes a row."
- q: "Each new form answer in the sheet is…"
  options: ["A new row", "A new sheet", "A chart"]
  answer: "A new row"
  why: "The Timestamp shows when it came in."
- q: "Can you use formulas like COUNTIF on form answers in the sheet?"
  options: ["Yes", "No", "Only on Sundays"]
  answer: "Yes"
  why: "The sheet works like any other."
:::

:::tutor
COUNTA counts cells that are not empty; it is new here, so explain it simply: "count how many names".
If a learner types into the response columns, show Undo, and suggest a new tab for their own work.
Responses are examples.
:::

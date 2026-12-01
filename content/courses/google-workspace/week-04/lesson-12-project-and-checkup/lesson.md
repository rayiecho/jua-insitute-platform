---
id: "gws-w04-l12"
course: "google-workspace"
week: 4
order: 12
title: "Week 4 project and check-up test"
goal: "You will use Drive, Docs and Sheets together in one project, then take a check-up test to see how much you have grown."
duration_min: 25
status: "draft"
type: "assessment"
compare_with: "gws-w00-start"
glossary:
  - en: "project"
    sw: "mradi"
  - en: "progress"
    sw: "maendeleo"
  - en: "mentor"
    sw: "mshauri"
---

:::video
script: video-script.md
:::

:::text
Well done! You have finished four weeks of Google Workspace. Today has two parts:

**Part 1: Your project (about 15 minutes).** Get ready for a job: organise your Drive, polish your CV, make a small budget sheet, and share safely with a mentor.

**Part 2: Check-up test (about 10 minutes).** The same questions as your starting test, plus new ones. Then you will see how much you have grown.
:::

:::illustration
src: images/celebration-gws.webp
alt: "Learners at the hub celebrating, one holding up a printed CV"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small group of young learners and a facilitator at a village computer hub celebrating, one learner proudly holding up a printed CV, warm sunlight and gold confetti."
:::

:::tip
Take your time. If you get stuck, look back at the lesson or ask the tutor for a hint.
:::

:::try
type: project
instructions: "Complete each step. The computer ticks it when it's done."
steps:
  - id: "folder"
    text: "In Drive, create a folder called Job Ready."
    uses: "drive-sim"
    check: "folder_exists:Job Ready"
  - id: "cv"
    text: "Create a document called My CV 2026 in Job Ready, with your name as Heading 1 and a bullet list of at least 3 skills."
    uses: "docs-sim"
    check: "bullet_count>=3"
  - id: "budget"
    text: "Create a sheet called Job search budget with Item, Cost (KSh), and 3 rows: Transport 300, Printing 100, Airtime 50."
    uses: "sheets-sim"
    check: "cell_equals:B4=50"
  - id: "sum"
    text: "In B5, add the costs with =SUM(B2:B4)"
    uses: "sheets-sim"
    check: "cell_equals:B5=450"
  - id: "share"
    text: "Share My CV 2026 with mentor@example.com as Viewer."
    uses: "drive-sim"
    check: "shared_with:mentor@example.com=viewer"
success: "Project complete! You used Drive, Docs and Sheets together, like a professional."
:::

:::quiz
- q: "Where can you keep files online, so you can open them from any computer?"
  options: ["Google Drive", "The Recycle Bin", "Notepad", "I don't know yet"]
  answer: "Google Drive"
  why: "Google Drive keeps your files online, safe in your account."
  scored: "start"
- q: "You want a friend to read your file but not change it. How do you share it?"
  options: ["As Viewer", "As Editor", "Send your password", "I don't know yet"]
  answer: "As Viewer"
  why: "Viewers can read a file but cannot change it."
  scored: "start"
- q: "Which app is best for writing a CV?"
  options: ["Google Docs", "Google Sheets", "Google Calendar", "I don't know yet"]
  answer: "Google Docs"
  why: "Google Docs is for writing documents, like a CV or a letter."
  scored: "start"
- q: "In a spreadsheet, what is B3?"
  options: ["The cell in column B, row 3", "A password", "A file name", "I don't know yet"]
  answer: "The cell in column B, row 3"
  why: "Each cell has a column letter and a row number."
  scored: "start"
- q: "Which formula adds the numbers in cells B2 to B5?"
  options: ["=SUM(B2:B5)", "=ADD B2 B5", "SUM B2-B5", "I don't know yet"]
  answer: "=SUM(B2:B5)"
  why: "=SUM adds up all the numbers in a range of cells."
  scored: "start"
- q: "Which app is best for a presentation to your youth group?"
  options: ["Google Slides", "Google Forms", "Gmail", "I don't know yet"]
  answer: "Google Slides"
  why: "Google Slides makes presentations, one slide at a time."
  scored: "start"
- q: "You want answers from 30 people about a youth event. Which app helps?"
  options: ["Google Forms", "Google Calendar", "Google Drive", "I don't know yet"]
  answer: "Google Forms"
  why: "Google Forms collects answers from many people and counts them for you."
  scored: "start"
- q: "How can you help chama members remember a meeting?"
  options: ["Create a Calendar event with a reminder", "Write it in Notepad", "Delete old emails", "I don't know yet"]
  answer: "Create a Calendar event with a reminder"
  why: "Google Calendar can remind everyone before the meeting."
  scored: "start"
- q: "You finish at the hub. What must you do?"
  options: ["Sign out of your Google account", "Leave it open", "Turn off the monitor only"]
  answer: "Sign out of your Google account"
  why: "Signing out keeps your account private."
  scored: "new"
- q: "How do you move a file into a folder in Drive?"
  options: ["Drag it onto the folder", "Press Enter", "Rename the folder"]
  answer: "Drag it onto the folder"
  why: "Or right-click, Organise, Move."
  scored: "new"
- q: "What does General access Restricted mean?"
  options: ["Only the people you added can open it", "Anyone can open it", "Nobody can open it"]
  answer: "Only the people you added can open it"
  why: "Restricted keeps the file private."
  scored: "new"
- q: "How do you make words bold?"
  options: ["Select them, then click B", "Press Tab", "Insert a table"]
  answer: "Select them, then click B"
  why: "Select first, then click the tool."
  scored: "new"
- q: "What does Suggesting mode do?"
  options: ["Shows changes for the owner to accept or reject", "Deletes the document", "Sends an email"]
  answer: "Shows changes for the owner to accept or reject"
  why: "Suggestions wait for the owner to accept them."
  scored: "new"
- q: "How do you get your CV as a PDF?"
  options: ["File, then Download, then PDF Document", "Insert, then Image", "Share, then Viewer"]
  answer: "File, then Download, then PDF Document"
  why: "The PDF goes to your Downloads folder."
  scored: "new"
- q: "A price is in B2 and the quantity in C2. Which formula gives the value?"
  options: ["=B2*C2", "=B2+C2", "B2 times C2"]
  answer: "=B2*C2"
  why: "The star means multiply, and formulas start with =."
  scored: "new"
- q: "Which cell is in column D, row 6?"
  options: ["D6", "6D", "F4"]
  answer: "D6"
  why: "Column letter first, then row number."
  scored: "new"
:::

:::results
compare_with: "gws-w00-start"
show: ["Starting test score (out of 8) and check-up score on the same 8 questions", "New questions score (out of 8)", "Project steps completed (out of 5)"]
message_template: "In 4 weeks you went from {start_score}/8 to {checkup_score}/8. You can now use Drive, Docs and Sheets. Well done!"
store: ["start_score", "checkup_score", "new_score", "project_steps"]
:::

:::tutor
Keep the mood positive: this is a celebration, not an exam to fear.
If a learner scores low, praise what they can now do and suggest which lessons to repeat. Never compare learners with each other.
Save every learner's starting and check-up scores; these numbers show Jua's impact.
:::

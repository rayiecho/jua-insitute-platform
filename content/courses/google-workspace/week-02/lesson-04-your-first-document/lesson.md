---
id: "gws-w02-l04"
course: "google-workspace"
week: 2
order: 4
title: "Your first document"
goal: "You will create a Google Doc, give it a name, and type text that saves by itself."
duration_min: 15
status: "draft"
glossary:
  - en: "document"
    sw: "hati"
  - en: "title"
    sw: "kichwa"
  - en: "autosave"
    sw: "kuhifadhi kiotomatiki"
  - en: "cursor"
    sw: "kishale"
---

:::video
script: video-script.md
:::

:::text
**Google Docs** is for writing: a CV, a letter, meeting minutes or a story.

**To start a new document:** in Drive, click **New** → **Google Docs** → **Blank document**.

1. Click **Untitled document** at the top left and type a name, like **My CV**.
2. Click on the white page and start typing.
3. Watch the top of the screen: **Saved to Drive**. Google Docs **saves by itself** every few seconds, so you never press Save.
:::

:::illustration
src: images/writing-cv.webp
alt: "A young woman typing her CV at the hub, a facilitator smiling beside her"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a village hub computer typing with concentration, a facilitator standing beside her and smiling, a notebook open on the table."
:::

:::tip
Make the document inside the right folder: open **CV and Letters** first, then click **New**. Your document is saved there.
:::

:::try
type: docs-sim
instructions: "Start your CV in Google Docs."
start:
  drive_folder: "CV and Letters"
  document: null
tasks:
  - id: "new-doc"
    text: "In the CV and Letters folder, create a new blank document."
    check: "doc_exists"
  - id: "title"
    text: "Name the document My CV."
    check: "doc_title:My CV"
  - id: "type-name"
    text: "Type your full name on the first line, then press Enter."
    check: "line_count>=1"
  - id: "type-about"
    text: "Type 2 sentences about yourself, for example where you live and what work you want."
    check: "word_count>=20"
  - id: "saved"
    text: "Look at the top of the page and find the words Saved to Drive."
    check: "autosave_seen"
:::

:::quiz
- q: "How do you name a new Google Doc?"
  options: ["Click Untitled document and type a name", "Press Ctrl + P", "Rename the browser"]
  answer: "Click Untitled document and type a name"
  why: "The name sits at the top left of the document."
- q: "Do you need to press Save in Google Docs?"
  options: ["No, it saves by itself", "Yes, every minute", "Only on Fridays"]
  answer: "No, it saves by itself"
  why: "Google Docs saves your work to Drive automatically."
- q: "What is Google Docs best for?"
  options: ["Writing documents like a CV or letter", "Adding up shop sales", "Watching videos"]
  answer: "Writing documents like a CV or letter"
  why: "Docs is for writing. Sheets is for numbers."
- q: "Where are Google Docs saved?"
  options: ["Automatically, in your Drive", "Only when you print", "On the desktop"]
  answer: "Automatically, in your Drive"
  why: "Docs saves as you type."
- q: "How do you start a new document?"
  options: ["Drive → + New → Google Docs", "Gmail → Compose", "Sheets → Chart"]
  answer: "Drive → + New → Google Docs"
  why: "It opens a blank document."
- q: "How do you undo a mistake?"
  options: ["Ctrl + Z", "Ctrl + S", "Delete the document"]
  answer: "Ctrl + Z"
  why: "Undo brings back what you just changed."
:::

:::tutor
Learners used to Notepad look for a Save button. Point to "Saved to Drive" at the top.
If the internet drops, Docs shows "Trying to connect". Explain that work is saved again once the connection returns; ask them not to close the tab.
Keep personal details on the practice CV general: no ID numbers.
:::

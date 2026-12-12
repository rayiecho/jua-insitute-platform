---
id: "gws-w01-m3"
course: "google-workspace"
week: 1
order: 3
title: "Your first document and a CV that looks good"
goal: "You will create a Google Doc, then write and format a clear, professional CV."
duration_min: 25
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
  - en: "heading"
    sw: "kichwa cha sehemu"
  - en: "bold"
    sw: "herufi nzito"
  - en: "bullet list"
    sw: "orodha ya vitone"
  - en: "font size"
    sw: "ukubwa wa herufi"
  - en: "skills"
    sw: "ujuzi"
---

:::video
script: video-script.md
:::

:::text
**Part 1: Your first document**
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

:::text
**Part 2: Making your CV look good**
:::

:::text
An employer looks at a CV for only a few seconds. Clear **headings** and **lists** help them find what they need.

**A simple CV has these parts:**

1. Your **name** and contact (phone, email)
2. **About me**: one or two sentences
3. **Education**: schools and years
4. **Skills**: for example typing, Google Docs, customer care, Swahili and English
5. **Experience**: jobs, volunteering, helping in a family duka or farm
:::

:::text
**Tools you need (on the toolbar):**

| Tool | How |
|---|---|
| Heading | Select the words → **Normal text** menu → **Heading 1** or **Heading 2** |
| Bold | Select the words → **B** (or Ctrl + B) |
| Bullet list | Select the lines → the **bulleted list** button |
| Font size | Select the words → change the **number** box, for example 20 |
:::

:::tip
Keep your CV to **one page**, with one clear font. Tidy is better than colourful.
:::

:::try
type: docs-sim
instructions: "Turn plain text into a tidy CV."
start:
  document: "My CV"
  text: ["Achieng Otieno", "Phone 07XX XXX XXX, achieng.otieno@example.com", "About me", "I am a hard-working young woman from Ogwedhi who wants to work in customer care.", "Education", "Ogwedhi Primary School", "Nyang'oma Secondary School", "Skills", "Typing", "Google Docs and Drive", "Customer care", "Swahili, English and Dholuo"]
tasks:
  - id: "name-big"
    text: "Make the name Achieng Otieno a Heading 1 and font size 20."
    check: "has_heading:Achieng Otieno"
  - id: "headings"
    text: "Make About me, Education and Skills into Heading 2."
    check: "heading_count>=4"
  - id: "bullets"
    text: "Turn the four skills into a bullet list."
    check: "bullet_count>=4"
  - id: "bold"
    text: "Make the word Skills bold."
    check: "has_bold:Skills"
  - id: "size"
    text: "Check the name is the biggest text on the page."
    check: "font_size_at_least:Achieng Otieno=20"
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
- q: "How do you make words bold?"
  options: ["Select them and click B", "Press Enter twice", "Change the title"]
  answer: "Select them and click B"
  why: "The B button (or Ctrl + B) makes selected words bold."
- q: "Why use headings in a CV?"
  options: ["They help the employer find each part quickly", "They make the CV longer", "They hide your phone number"]
  answer: "They help the employer find each part quickly"
  why: "Clear headings guide the reader's eyes."
:::

:::tutor
Learners used to Notepad look for a Save button. Point to "Saved to Drive" at the top.
If the internet drops, Docs shows "Trying to connect". Explain that work is saved again once the connection returns; ask them not to close the tab.
Keep personal details on the practice CV general: no ID numbers.

The most common mistake: learners click the button without selecting the words first. Teach "select first, then click".
Encourage learners to list real skills: helping in a duka, farming, caring for siblings, church or youth group roles all count as experience.
Use the example name in practice; learners can replace it with their own details.
:::

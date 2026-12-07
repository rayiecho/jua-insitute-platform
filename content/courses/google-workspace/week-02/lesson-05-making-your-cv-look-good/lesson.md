---
id: "gws-w02-l05"
course: "google-workspace"
week: 2
order: 5
title: "Making your CV look good"
goal: "You will use headings, bold, bullet lists and font size to make a clear, tidy CV."
duration_min: 15
status: "draft"
glossary:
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
- q: "How do you make words bold?"
  options: ["Select them and click B", "Press Enter twice", "Change the title"]
  answer: "Select them and click B"
  why: "The B button (or Ctrl + B) makes selected words bold."
- q: "Why use headings in a CV?"
  options: ["They help the employer find each part quickly", "They make the CV longer", "They hide your phone number"]
  answer: "They help the employer find each part quickly"
  why: "Clear headings guide the reader's eyes."
- q: "What is the best length for a first CV?"
  options: ["About one page", "Ten pages", "One line"]
  answer: "About one page"
  why: "A short, tidy CV is easier to read."
- q: "How do you make text bigger?"
  options: ["Change the font size", "Press Enter many times", "Add spaces"]
  answer: "Change the font size"
  why: "Use the number box in the toolbar."
- q: "What makes a list with dots?"
  options: ["Bulleted list", "Bold", "Comment"]
  answer: "Bulleted list"
  why: "Good for skills on a CV."
- q: "Which keyboard shortcut makes text bold?"
  options: ["Ctrl + B", "Ctrl + P", "Ctrl + Z"]
  answer: "Ctrl + B"
  why: "Select the text first."
:::

:::tutor
The most common mistake: learners click the button without selecting the words first. Teach "select first, then click".
Encourage learners to list real skills: helping in a duka, farming, caring for siblings, church or youth group roles all count as experience.
Use the example name in practice; learners can replace it with their own details.
:::

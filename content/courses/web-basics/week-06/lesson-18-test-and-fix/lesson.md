---
id: "web-w06-l18"
course: "web-basics"
week: 6
order: 18
title: "Test and fix your site"
goal: "You will test a site on different screens, use the browser's developer tools, and fix common bugs."
duration_min: 15
status: "draft"
glossary:
  - en: "test"
    sw: "jaribu"
  - en: "bug"
    sw: "hitilafu"
  - en: "fix"
    sw: "rekebisha"
  - en: "developer tools"
    sw: "zana za msanidi"
---

:::video
script: video-script.md
:::

:::text
Before you share a site, **test** it like a visitor would.

**Testing checklist:**

- [ ] Open it on a **phone** and a **computer**.
- [ ] Click **every link** and button.
- [ ] Do all **images** load? Is the alt text there?
- [ ] Is the text easy to read in **sunlight**?
- [ ] Is the **WhatsApp/phone link** correct?
- [ ] Any errors in the **console**?
- [ ] Ask **one other person** to use it.

**Developer tools** (right-click → **Inspect**, or F12):

- **Elements**: see and test HTML and CSS changes live (they don't save; copy fixes into your files).
- **Console**: JavaScript errors and messages.
- **Device toolbar** (phone icon): see your page at phone sizes.

**Common bugs and fixes:**

| Bug | Usual cause |
|---|---|
| Image doesn't show | Wrong path or capital letters |
| Styles don't work | style.css not linked, or a missing `}` or `;` |
| Button does nothing | JavaScript error, or id spelled differently |
| Page too wide on phone | Missing viewport tag, or a fixed width |
| Change not showing online | Browser **cache**: refresh, or wait a minute |
:::

:::illustration
src: images/testing.webp
alt: "Two friends testing a website on a laptop and a phone together"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Two young friends sitting side by side at a hub, one checking a website on a laptop with developer tools open, the other checking the same site on a phone, both concentrating."
:::

:::tip
Fix one bug at a time, then test again. Changing many things at once makes new bugs harder to find.
:::

:::try
type: code-editor
mode: "debug"
instructions: "This site has 5 bugs. Use the preview, console and device view to find and fix them all."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <title>Keza Salon</title>\n  <link rel=\"stylesheet\" href=\"styles.css\">\n</head>\n<body>\n  <h1>Keza Salon</h1>\n  <img src=\"Images/salon.jpg\" alt=\"Inside Keza Salon with two styling chairs\">\n  <button id=\"book\">Book now</button>\n  <p id=\"msg\"></p>\n  <a href=\"https://wa.me/+250 788 000 000\">Chat on WhatsApp</a>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; \nh1 { color: #C97A2B; }\n"
    script.js: "document.querySelector('#booking').addEventListener('click', function () {\n  document.querySelector('#msg').textContent = 'Thank you! We will call you.';\n});\n"
  assets: ["images/salon.jpg"]
  preview_widths: [360, 1024]
tasks:
  - id: "css"
    text: "Fix the CSS link (the file is style.css) and the missing bracket."
    check: "css_applied:h1{color}"
  - id: "img"
    text: "Fix the image path."
    check: "no_broken_links"
  - id: "js"
    text: "Fix the JavaScript so the Book button works."
    check: "click_changes_text:#book->#msg"
  - id: "wa"
    text: "Fix the WhatsApp link (no +, no spaces)."
    check: "html_attr:a[href^=https://wa.me/250]"
  - id: "viewport"
    text: "Make it fit phones properly."
    check: "html_has:head meta[name=viewport]"
:::

:::quiz
- q: "The button does nothing. Where do you look first?"
  options: ["The console", "The colours", "The title"]
  answer: "The console"
  why: "JavaScript errors show there."
- q: "Your change doesn't show online. What might help?"
  options: ["Refresh or wait a minute (cache)", "Delete the site", "Buy a new phone"]
  answer: "Refresh or wait a minute (cache)"
  why: "Browsers keep old copies for speed."
- q: "Which is the best way to fix bugs?"
  options: ["One at a time, testing after each fix", "All at once", "Ignore them"]
  answer: "One at a time, testing after each fix"
  why: "It's easier to see what worked."
- q: "Which tool shows your page at phone sizes?"
  options: ["The device toolbar in Inspect", "The address bar", "The printer"]
  answer: "The device toolbar in Inspect"
  why: "Click the phone icon in developer tools."
- q: "You fixed something in Inspect → Elements. What next?"
  options: ["Copy the fix into your files", "Nothing: it saves by itself", "Close the browser"]
  answer: "Copy the fix into your files"
  why: "Changes in Elements don't save."
- q: "Styles don't work at all. What is a usual cause?"
  options: ["style.css isn't linked, or a } or ; is missing", "The images are too small", "The page has a title"]
  answer: "style.css isn't linked, or a } or ; is missing"
  why: "Check the <link> and the CSS punctuation."
:::

:::tutor
The five bugs: wrong CSS file name and missing }, Images/ capital I, #booking vs #book, wa.me number with + and spaces, missing viewport. Guide with questions rather than answers.
:::

---
id: "web-w07-l19"
course: "web-basics"
week: 7
order: 19
title: "Project and check-up test"
goal: "You will build and publish a one-page website for a real or invented local business, then take a check-up test to see how much you've grown."
duration_min: 60
status: "draft"
type: "assessment"
compare_with: "web-w00-start"
glossary:
  - en: "project"
    sw: "mradi"
  - en: "portfolio"
    sw: "jalada la kazi"
  - en: "progress"
    sw: "maendeleo"
---

:::video
script: video-script.md
:::

:::text
Congratulations! You've finished **Web basics**. Today has two parts:

**Part 1: Your business website project (about 45 minutes, or over a few sessions).**

Build a **one-page website** for a local business: your own, a family member's, or one in your village (ask the owner first!). It must have:

- a header with the business name and a menu with jump links,
- a clear message at the top and a big **WhatsApp** or **call** button,
- a section with products or services and a **price table**,
- at least one image with good alt text,
- a footer with location and contact,
- one small JavaScript feature (for example, a price calculator, opening-hours message, or dark mode),
- it must work well on a **phone**.

Then **publish** it with GitHub Pages and share the link.

**Part 2: Check-up test (about 10 minutes).** The same questions as your starting test, plus new ones. Then you'll see how much you've grown.
:::

:::illustration
src: images/celebration-web.webp
alt: "A business owner proudly showing her new website to customers on her phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A proud market vendor showing her new website on her phone to two smiling customers at her stall, the young learner who built it standing beside her grinning, warm golden light."
:::

:::tip
This site is the first item in your portfolio: proof that you can build websites. Keep improving it.
:::

:::try
type: project
instructions: "Build in the code editor, then publish. The computer ticks each step when it's done."
steps:
  - id: "structure"
    text: "Header with nav jump links, main with at least 2 sections, footer."
    uses: "code-editor"
    check: "html_has:header nav a[href^=#],main section,footer"
  - id: "contact"
    text: "A button-style WhatsApp or phone link near the top."
    uses: "code-editor"
    check: "html_attr:a.button[href^=https://wa.me/|tel:]"
  - id: "table"
    text: "A price table with a header row and at least 3 items."
    uses: "code-editor"
    check: "html_count:table tr>=4"
  - id: "access"
    text: "lang, alt text, heading order and contrast all pass."
    uses: "code-editor"
    check: "accessibility_basic_pass"
  - id: "mobile"
    text: "Viewport tag, and no sideways scrolling at 360px."
    uses: "code-editor"
    check: "no_horizontal_scroll:360"
  - id: "js"
    text: "One working JavaScript feature with no console errors."
    uses: "code-editor"
    check: "js_feature_works"
  - id: "publish"
    text: "Published on GitHub Pages (real or simulator). Paste the link."
    uses: "browser-sim"
    check: "site_url_submitted"
success: "Project complete! You built and published a real website. Share it with the business owner and your family."
:::

:::quiz
- q: "What does a web browser (like Chrome) do?"
  options: ["Shows websites on your screen", "Stores all websites in your phone", "Charges your phone", "I don't know yet"]
  answer: "Shows websites on your screen"
  why: "The browser asks a server for the website and shows it to you."
  scored: "start"
- q: "What is HTML used for?"
  options: ["The structure and content of a web page", "Only the colours of a page", "Sending mobile money", "I don't know yet"]
  answer: "The structure and content of a web page"
  why: "HTML gives a page its headings, paragraphs, images and links."
  scored: "start"
- q: "Which HTML tag makes the biggest heading?"
  options: ["<h1>", "<h6>", "<p>", "I don't know yet"]
  answer: "<h1>"
  why: "<h1> is the main heading. <h6> is the smallest."
  scored: "start"
- q: "What is CSS used for?"
  options: ["How the page looks: colours, fonts, spacing", "The page's text only", "Making the internet faster", "I don't know yet"]
  answer: "How the page looks: colours, fonts, spacing"
  why: "CSS styles the HTML."
  scored: "start"
- q: "Which HTML tag makes a link?"
  options: ["<a>", "<link-to>", "<img>", "I don't know yet"]
  answer: "<a>"
  why: "<a href=\"...\"> makes a link."
  scored: "start"
- q: "Why do we add alt text to images?"
  options: ["It describes the image for people who can't see it", "It makes the image bigger", "It changes the colour", "I don't know yet"]
  answer: "It describes the image for people who can't see it"
  why: "Screen readers read alt text aloud. It also shows if the image doesn't load."
  scored: "start"
- q: "What does JavaScript add to a web page?"
  options: ["Actions, like responding when you click a button", "Only pictures", "The domain name", "I don't know yet"]
  answer: "Actions, like responding when you click a button"
  why: "JavaScript makes pages interactive."
  scored: "start"
- q: "Most people in Rwanda and Kenya open websites on..."
  options: ["Phones", "Televisions", "Radios", "I don't know yet"]
  answer: "Phones"
  why: "So pages must work well on small screens."
  scored: "start"
- q: "Which tag holds the main menu?"
  options: ["<nav>", "<footer>", "<table>"]
  answer: "<nav>"
  why: "nav = navigation."
  scored: "new"
- q: "How do you select class=\"button\" in CSS?"
  options: [".button", "#button", "button()"]
  answer: ".button"
  why: "A dot for classes."
  scored: "new"
- q: "Which is space INSIDE an element's border?"
  options: ["padding", "margin", "gap"]
  answer: "padding"
  why: "Margin is outside."
  scored: "new"
- q: "What does the viewport meta tag do?"
  options: ["Makes the page fit the phone's width", "Adds a menu", "Publishes the site"]
  answer: "Makes the page fit the phone's width"
  why: "Always include it."
  scored: "new"
- q: "Where does display: flex go?"
  options: ["On the parent box", "On each child", "In the HTML title"]
  answer: "On the parent box"
  why: "The parent controls the layout."
  scored: "new"
- q: "A button does nothing when clicked. Where do you look first?"
  options: ["The browser console", "The image folder", "The page title"]
  answer: "The browser console"
  why: "JavaScript errors show there."
  scored: "new"
- q: "What must the home page file be called?"
  options: ["index.html", "home.html", "Main.html"]
  answer: "index.html"
  why: "Servers open it automatically."
  scored: "new"
- q: "What does Number(input.value) do?"
  options: ["Turns the input's text into a number", "Counts the inputs", "Deletes the value"]
  answer: "Turns the input's text into a number"
  why: "Inputs give text."
  scored: "new"
:::

:::results
compare_with: "web-w00-start"
show: ["Starting test score (out of 8) and check-up score on the same 8 questions", "New questions score (out of 8)", "Project steps completed (out of 7)", "Link to the learner's published site"]
message_template: "You went from {start_score}/8 to {checkup_score}/8, and your website is live. Well done, web developer!"
store: ["start_score", "checkup_score", "new_score", "project_steps", "site_url"]
certificate:
  title: "Web Basics"
  issued_by: "Jua Institute"
  requires: "final_score>=6 and capstone_steps>=6"
:::

:::tutor
Visit each learner's published site and give two strengths and one improvement.
Make sure learners asked the business owner before publishing their name, photos or phone number.
If a learner scores low, name the lessons to repeat. Never shame anyone. Point strong learners to the advanced Frontend course when it opens.
:::

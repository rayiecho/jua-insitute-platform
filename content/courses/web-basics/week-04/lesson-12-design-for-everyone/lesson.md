---
id: "web-w04-l12"
course: "web-basics"
week: 4
order: 12
title: "Good design for everyone"
goal: "You will improve a page's readability and accessibility with spacing, contrast, headings and alt text."
duration_min: 15
status: "draft"
glossary:
  - en: "design"
    sw: "muundo"
  - en: "accessible"
    sw: "inayofikika kwa wote"
  - en: "blind"
    sw: "kipofu"
  - en: "readable"
    sw: "inayosomeka"
---

:::video
script: video-script.md
:::

:::text
A good website is **easy for everyone**, including people who are blind, have low vision, use old phones or are in a hurry.

**Checklist:**

1. **One clear message** at the top: what is this, and what should I do? ("Fresh bread daily in Muhoroni. Order on WhatsApp.")
2. **Contrast:** dark text on light, or light on dark.
3. **Space:** use padding and margin. Crowded pages are hard to read.
4. **Headings in order:** h1 → h2 → h3. Don't skip.
5. **Alt text** on every meaningful image.
6. **Link text** that says where it goes.
7. **`lang`** on the html tag: `<html lang="en">`. Screen readers then use the right voice.
8. **Fast:** small images, not too many fonts.

**Tools:** browsers have a free **Lighthouse** check (Inspect → Lighthouse) that scores accessibility and speed.
:::

:::illustration
src: images/accessible.webp
alt: "Different people using the same website: an elderly man with glasses, a woman using a screen reader, a young person in sunlight"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Three people using phones in a sunny village square: an elderly man with thick glasses reading large text, a young woman listening through earphones, and a teenager shading his screen with his hand."
:::

:::tip
Test your page with someone else: a parent, a customer, a friend. Watch where they get confused.
:::

:::try
type: code-editor
mode: "html-css"
instructions: "This page has 6 problems. Fix them all. The checker shows how many are left."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>Bakery</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h3>Otieno's Bakery</h3>\n  <img src=\"images/bread.jpg\">\n  <h1>Fresh every morning</h1>\n  <a href=\"https://wa.me/254700000000\">Click here</a>\n</body>\n</html>\n"
    style.css: "body { color: #BBBBBB; background: #FFFFFF; margin: 0; padding: 0; }\nimg { max-width: 100%; height: auto; }\n"
  assets: ["images/bread.jpg"]
tasks:
  - id: "lang"
    text: "Add lang=\"en\" to the <html> tag."
    check: "html_attr:html[lang]"
  - id: "order"
    text: "Fix the heading order: the page title should be the <h1>."
    check: "headings_in_order"
  - id: "alt"
    text: "Add alt text to the image."
    check: "html_attr:img[alt>=4words]"
  - id: "link"
    text: "Change \"Click here\" to text that says what it does."
    check: "html_not_text:a=click here"
  - id: "contrast"
    text: "Fix the text contrast."
    check: "contrast_ok:body"
  - id: "space"
    text: "Add padding to the body so text doesn't touch the edges."
    check: "css_rule:body{padding>=12px}"
:::

:::quiz
- q: "Why add lang=\"en\" to <html>?"
  options: ["So screen readers use the right language", "To translate the page", "To make it faster"]
  answer: "So screen readers use the right language"
  why: "It helps assistive tools."
- q: "Which heading order is correct?"
  options: ["h1 → h2 → h3", "h3 → h1 → h2", "h2 → h4 → h1"]
  answer: "h1 → h2 → h3"
  why: "Don't skip levels."
- q: "What's the best way to find design problems?"
  options: ["Watch a real person use your page", "Only look at it yourself", "Add more colours"]
  answer: "Watch a real person use your page"
  why: "Real users show real problems."
- q: "What should the top of a page tell visitors?"
  options: ["What this is and what to do", "Every detail about the business", "Nothing: just a big photo"]
  answer: "What this is and what to do"
  why: "One clear message, e.g. \"Fresh bread daily. Order on WhatsApp.\""
- q: "Which free browser check scores accessibility and speed?"
  options: ["Lighthouse", "Notepad", "Calculator"]
  answer: "Lighthouse"
  why: "Inspect → Lighthouse."
- q: "Why leave space (padding and margin) on a page?"
  options: ["Crowded pages are hard to read", "It makes the page load faster", "Browsers need it"]
  answer: "Crowded pages are hard to read"
  why: "Space helps the eye find things."
:::

:::tutor
Lighthouse is in Chrome DevTools. Remind learners that accessibility helps everyone, not only people with disabilities.
:::

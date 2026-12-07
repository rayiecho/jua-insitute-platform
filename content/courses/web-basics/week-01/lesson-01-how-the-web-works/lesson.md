---
id: "web-w01-l01"
course: "web-basics"
week: 1
order: 1
title: "How the web works"
goal: "You will explain browsers, servers, web addresses (URLs) and domains in simple words."
duration_min: 15
status: "draft"
glossary:
  - en: "website"
    sw: "tovuti"
  - en: "browser"
    sw: "kivinjari"
  - en: "server"
    sw: "seva"
  - en: "web address (URL)"
    sw: "anwani ya tovuti"
  - en: "domain"
    sw: "jina la kikoa"
---

:::video
script: video-script.md
:::

:::text
When you open a website, this happens in about one second:

1. You type a **web address** (**URL**), like `https://juainstitute.tech`, into your **browser** (Chrome, Firefox, Safari...).
2. The browser sends a **request** over the internet to a **server**: a computer that is always on and stores the website's files.
3. The server sends back the files: **HTML**, **CSS**, **JavaScript** and images.
4. Your browser reads the files and **shows the page**.

**Parts of a URL:**

| Part | Example | Means |
|---|---|---|
| Protocol | `https://` | How to connect. **s** = secure |
| Domain | `juainstitute.tech` | The website's name |
| Path | `/courses` | Which page |

**The three languages of the web:**

- **HTML**: the **structure** and content (like the walls and rooms of a house),
- **CSS**: the **look** (paint and decoration),
- **JavaScript**: the **actions** (lights and doors that work).
:::

:::illustration
src: images/how-web-works.webp
alt: "A phone sending a request to a distant server building and receiving a web page"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young person in a village holding a phone, a soft golden dotted line travelling across hills to a small building full of glowing computers, and a page-shaped shape travelling back to the phone."
:::

:::tip
A domain like juainstitute.tech is rented every year. Hosting is where the files live. They are two different things.
:::

:::try
type: code-editor
mode: "explore"
instructions: "Explore a real page. Look at its HTML, CSS and JavaScript, then answer."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Mama Grace's Duka</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Mama Grace's Duka</h1>\n  <p>Fresh bread every morning.</p>\n  <button id=\"hello\">Say hello</button>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: sans-serif; background: #FFF6E5; }\nh1 { color: #C97A2B; }\n"
    script.js: "document.getElementById('hello').onclick = function () {\n  alert('Karibu!');\n};\n"
  readonly: true
tasks:
  - id: "html"
    text: "Open index.html. Which file gives the page its words and structure? Choose one."
    check: "answer_matches:index.html"
  - id: "css"
    text: "Open style.css. What colour is the heading? Type the colour code."
    check: "answer_matches:#C97A2B"
  - id: "js"
    text: "Click the button in the preview. Which file made that happen?"
    check: "answer_matches:script.js"
  - id: "url"
    text: "In https://juainstitute.tech/courses, what is the domain?"
    check: "answer_matches:juainstitute.tech"
:::

:::quiz
- q: "What is a server?"
  options: ["A computer that stores websites and sends them when asked", "A type of browser", "A phone charger"]
  answer: "A computer that stores websites and sends them when asked"
  why: "It's always on and connected."
- q: "Which language controls how a page looks?"
  options: ["CSS", "HTML", "JavaScript"]
  answer: "CSS"
  why: "CSS is the paint and decoration."
- q: "In https://example.com/about, what is \"/about\"?"
  options: ["The path (which page)", "The domain", "The protocol"]
  answer: "The path (which page)"
  why: "The domain is example.com."
- q: "What happens first when you open a website?"
  options: ["You type the web address into the browser", "The server shows the page", "The browser deletes the page"]
  answer: "You type the web address into the browser"
  why: "The browser then sends a request to the server."
- q: "What does the \"s\" in https:// mean?"
  options: ["Secure", "Small", "Shop"]
  answer: "Secure"
  why: "https is the secure way to connect."
- q: "Which language adds actions, like buttons that do something?"
  options: ["JavaScript", "HTML", "CSS"]
  answer: "JavaScript"
  why: "HTML is structure, CSS is the look, JavaScript is the actions."
:::

:::tutor
In the simulator, the JavaScript alert is replaced by a friendly message inside the preview (no browser pop-ups).
Keep the house metaphor: HTML walls, CSS paint, JavaScript electricity.
:::

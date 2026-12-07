---
id: "web-w05-l14"
course: "web-basics"
week: 5
order: 14
title: "Clicks and changes"
goal: "You will select elements, respond to button clicks, and change text and styles on the page."
duration_min: 15
status: "draft"
glossary:
  - en: "click"
    sw: "bofya"
  - en: "event"
    sw: "tukio"
  - en: "function"
    sw: "kitendakazi"
  - en: "change"
    sw: "badilisha"
---

:::video
script: video-script.md
:::

:::text
JavaScript can **find** elements and **change** them when something happens (an **event**, like a click).

**1. Find an element:**

```js
const button = document.querySelector("#greet");
const message = document.querySelector("#message");
```

`querySelector` uses CSS selectors: `#id`, `.class`, `p`.

**2. Do something on click:**

```js
button.addEventListener("click", function () {
  message.textContent = "Karibu! Welcome to Jua Hub.";
});
```

- `addEventListener("click", ...)` = "when clicked, run this **function**".
- A **function** is a block of code inside `{ }` that runs when called.
- `textContent` changes the text.

**Change styles or classes:**

```js
message.style.color = "#C97A2B";
document.body.classList.toggle("dark");   // add or remove a class
```

**HTML:**

```html
<button id="greet">Say hello</button>
<p id="message"></p>
```
:::

:::illustration
src: images/clicks.webp
alt: "A finger tapping a button and a friendly message appearing"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A close-up of a finger tapping a big golden button on a phone screen, a friendly message bubble popping up above it with small sparkles."
:::

:::tip
If nothing happens when you click, open the console. Is there an error? Is the id spelled the same in HTML and JavaScript?
:::

:::try
type: code-editor
mode: "html-css-js"
instructions: "Make the page respond to clicks."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>Clicks</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Jua Hub</h1>\n  <button id=\"greet\">Say hello</button>\n  <p id=\"message\"></p>\n  <button id=\"mode\">Dark mode</button>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; }\nbody.dark { background: #17140F; color: #FFF6E5; }\nbutton { padding: 12px 18px; font-size: 16px; }\n"
    script.js: "// Find the elements\n\n"
tasks:
  - id: "find"
    text: "Use querySelector to find the greet button and the message paragraph."
    check: "js_has:querySelector"
  - id: "click"
    text: "When greet is clicked, show a welcome message in the paragraph."
    check: "click_changes_text:#greet->#message"
  - id: "dark"
    text: "When the Dark mode button is clicked, toggle the class \"dark\" on the body."
    check: "click_toggles_class:#mode->body.dark"
  - id: "noerror"
    text: "Check the console: no errors."
    check: "no_console_errors"
:::

:::quiz
- q: "How do you find the element with id=\"message\"?"
  options: ["document.querySelector(\"#message\")", "document.find(message)", "getMessage()"]
  answer: "document.querySelector(\"#message\")"
  why: "querySelector uses CSS selectors."
- q: "What does addEventListener(\"click\", ...) do?"
  options: ["Runs code when the element is clicked", "Adds a new button", "Deletes the element"]
  answer: "Runs code when the element is clicked"
  why: "Click is the event."
- q: "Which changes an element's text?"
  options: ["textContent", "style.text", "changeText"]
  answer: "textContent"
  why: "element.textContent = \"...\""
- q: "What is a function?"
  options: ["A block of code inside { } that runs when called", "A kind of picture", "A CSS colour"]
  answer: "A block of code inside { } that runs when called"
  why: "addEventListener runs your function on a click."
- q: "What does classList.toggle(\"dark\") do?"
  options: ["Adds the class if it's missing, removes it if it's there", "Deletes the page", "Makes all text dark forever"]
  answer: "Adds the class if it's missing, removes it if it's there"
  why: "Toggle switches it on and off."
- q: "You click and nothing happens. What do you check first?"
  options: ["The console for errors", "The colour of the button", "The page title"]
  answer: "The console for errors"
  why: "A JavaScript error or a wrong id is the usual cause."
:::

:::tutor
Common errors: script tag in the head before elements exist, id spelling mismatches, missing brackets. Guide learners to the console.
:::

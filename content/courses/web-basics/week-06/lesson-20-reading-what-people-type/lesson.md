---
id: "web-w06-l20"
course: "web-basics"
week: 6
order: 20
title: "Reading what people type"
goal: "You will read a visitor's input from a form with JavaScript and show a personal message on the page."
duration_min: 15
status: "draft"
glossary:
  - en: "input"
    sw: "kiingizo"
  - en: "value"
    sw: "thamani"
  - en: "event"
    sw: "tukio"
  - en: "message"
    sw: "ujumbe"
---

:::video
script: video-script.md
:::

:::text
Last week, you used buttons and clicks. Now your page will **listen to what visitors type**.

**Three steps:**
1. **Find** the box: `const nameBox = document.getElementById("name");`
2. **Read** what's inside: `nameBox.value`
3. **Show** a result: `document.getElementById("result").textContent = "Karibu, " + nameBox.value + "!";`

Put steps 2 and 3 inside a function that runs when the button is clicked.

```js
document.getElementById("go").addEventListener("click", function () {
  const name = document.getElementById("name").value;
  document.getElementById("result").textContent = "Karibu, " + name + "!";
});
```

**Numbers:** what people type is always **text**. To do maths, change it into a number with `Number(...)`:
`const qty = Number(document.getElementById("qty").value);`
:::

:::illustration
src: images/input-flow.webp
alt: "A diagram: a visitor types in a box, JavaScript reads it, and a message appears"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Simple flat diagram: a phone screen with a text box being typed into, an arrow to a small gold gear, then an arrow to a friendly greeting message on screen."
:::

:::tip
Use `textContent` (not `innerHTML`) to show what visitors type. It's safer: it shows their words as plain text and never runs them as code.
:::

:::try
type: code-editor
mode: "html-css-js"
instructions: "Make the page greet the visitor by name, then count how many items they want."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <title>Greeting</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Jua Bakery</h1>\n  <input id=\"name\" placeholder=\"Your name\">\n  <input id=\"qty\" type=\"number\" placeholder=\"How many loaves?\">\n  <button id=\"go\">Continue</button>\n  <p id=\"result\"></p>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; max-width: 480px; }\ninput, select, button { font-size: 18px; padding: 8px; margin: 6px 0; width: 100%; }\nbutton { background: #E8A93C; border: none; border-radius: 8px; }\n#result { font-weight: bold; margin-top: 12px; }\n"
    script.js: "// 1. Listen for a click on the button with id=\"go\"\n// 2. Read the name and quantity\n// 3. Show a message in #result\n"
  preview_widths: [360]
tasks:
  - id: "listen"
    text: "Add a click listener to the Continue button."
    check: "js_listener:#go:click"
  - id: "greet"
    text: "Show \"Karibu, [name]!\" in #result using textContent."
    check: "output_contains_input:#name"
  - id: "number"
    text: "Use Number() to read the quantity, and add \"You want [qty] loaves.\" to the message."
    check: "uses:Number("
  - id: "test"
    text: "Test it in the preview with your own name and a number."
    check: "preview_interacted"
:::

:::quiz
- q: "How do you read what someone typed in a box?"
  options: [".value", ".colour", ".click"]
  answer: ".value"
  why: "The value property holds the text in the box."
- q: "What type is the value of an input box?"
  options: ["Text (a string)", "Always a number", "A picture"]
  answer: "Text (a string)"
  why: "Use Number() before doing maths."
- q: "Which is safer for showing a visitor's words?"
  options: ["textContent", "innerHTML", "alert"]
  answer: "textContent"
  why: "It shows the words as text, never as code."
:::

:::tutor
Common bugs: the script tag above the HTML elements (move it to the end of body), typos in ids, and forgetting Number() so that "2" + "3" becomes "23". Let learners find the bug before giving the answer.
:::

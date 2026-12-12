---
id: "web-w06-l21"
course: "web-basics"
week: 6
order: 21
title: "Making decisions with if and else"
goal: "You will use if, else if and else to check what a visitor typed and respond in different ways."
duration_min: 15
status: "draft"
glossary:
  - en: "condition"
    sw: "sharti"
  - en: "decision"
    sw: "uamuzi"
  - en: "check"
    sw: "kuhakiki"
  - en: "error"
    sw: "kosa"
---

:::video
script: video-script.md
:::

:::text
Real pages make decisions. Is the box empty? Is the quantity too big? Does the customer get free delivery?

```js
if (qty <= 0) {
  result.textContent = "Please enter at least 1.";
} else if (qty >= 10) {
  result.textContent = "Great! Orders of 10 or more get free delivery.";
} else {
  result.textContent = "Thank you for your order.";
}
```

**Comparisons:**
| Sign | Means |
|---|---|
| `===` | is equal to |
| `!==` | is not equal to |
| `>` `<` | bigger / smaller than |
| `>=` `<=` | bigger or equal / smaller or equal |

**Checking for empty boxes:** `if (name === "") { ... }`

Checking input before using it is called **validation**. It stops mistakes and makes your page friendly.
:::

:::illustration
src: images/if-else.webp
alt: "A path that splits into three, like if, else if and else"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly flat illustration of a village path splitting into three paths with gold signposts, a young person choosing a path."
:::

:::tip
Give helpful messages. Instead of "Error!", say exactly what to fix: "Please type your phone number."
:::

:::try
type: code-editor
mode: "html-css-js"
instructions: "Add checks to the bakery order: no empty name, a sensible quantity, and free delivery for big orders."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <title>Order check</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Jua Bakery</h1>\n  <input id=\"name\" placeholder=\"Your name\">\n  <input id=\"qty\" type=\"number\" placeholder=\"How many loaves?\">\n  <button id=\"go\">Check order</button>\n  <p id=\"result\"></p>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; max-width: 480px; }\ninput, select, button { font-size: 18px; padding: 8px; margin: 6px 0; width: 100%; }\nbutton { background: #E8A93C; border: none; border-radius: 8px; }\n#result { font-weight: bold; margin-top: 12px; }\n"
    script.js: "document.getElementById(\"go\").addEventListener(\"click\", function () {\n  const name = document.getElementById(\"name\").value;\n  const qty = Number(document.getElementById(\"qty\").value);\n  const result = document.getElementById(\"result\");\n  // Add your if / else if / else here\n});\n"
  preview_widths: [360]
tasks:
  - id: "empty"
    text: "If the name is empty, show \"Please type your name.\""
    check: "behaviour:empty_name_message"
  - id: "zero"
    text: "If the quantity is 0 or less, ask for at least 1."
    check: "behaviour:qty_min_message"
  - id: "free"
    text: "If the quantity is 10 or more, mention free delivery."
    check: "behaviour:free_delivery_at:10"
  - id: "normal"
    text: "Otherwise, thank the customer by name."
    check: "behaviour:thank_by_name"
:::

:::quiz
- q: "Which sign checks if two things are equal?"
  options: ["===", "=", "=>"]
  answer: "==="
  why: "One = gives a value; === compares."
- q: "What is validation?"
  options: ["Checking input before using it", "Making the page colourful", "Publishing the site"]
  answer: "Checking input before using it"
  why: "It prevents mistakes."
- q: "Which message is most helpful?"
  options: ["Please type your phone number.", "Error!", "Wrong."]
  answer: "Please type your phone number."
  why: "Tell people exactly what to fix."
:::

:::tutor
The = vs === confusion is the most common bug. When a condition always seems true, check for a single =.
Order matters in if / else if chains: the first true condition wins. Let learners test the edge cases 0, 1, 9 and 10.
:::

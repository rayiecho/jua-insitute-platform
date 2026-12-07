---
id: "web-w05-l13"
course: "web-basics"
week: 5
order: 13
title: "JavaScript: first steps"
goal: "You will write JavaScript that stores values in variables, does maths and shows results in the console."
duration_min: 15
status: "draft"
glossary:
  - en: "variable"
    sw: "kigezo / kibadilika"
  - en: "value"
    sw: "thamani"
  - en: "console"
    sw: "konsoli"
  - en: "string (text)"
    sw: "maandishi"
---

:::video
script: video-script.md
:::

:::text
**JavaScript** goes in a file like `script.js`, linked at the **end** of the `<body>`:

```html
<script src="script.js"></script>
```

**Variables** store values. Use `const` (won't change) or `let` (can change):

```js
const shopName = "Mama Grace's Duka";   // text (string) in quotes
let price = 60;                         // number
let quantity = 3;
let total = price * quantity;           // 180

console.log(shopName);
console.log("Total:", total);
```

- `console.log()` shows a value in the **console** (a hidden panel for developers: right-click → Inspect → Console).
- Maths: `+  -  *  /`
- `//` starts a **comment**: a note for humans, ignored by the computer.

**Text and numbers:**

```js
"Total: " + total     // "Total: 180"
`Total: ${total}`     // the same, using backticks
```

Small mistakes (a missing quote or bracket) stop the code. The console shows the **error and the line number**. Read it!
:::

:::illustration
src: images/javascript.webp
alt: "A young woman typing code while a small console panel shows a result"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a laptop in a hub, typing short lines of code, a small dark panel at the bottom of the screen showing a glowing result, a cup of tea beside her."
:::

:::tip
Use clear variable names: totalPrice, not tp. Your future self will thank you.
:::

:::try
type: code-editor
mode: "js-console"
instructions: "Write JavaScript that calculates a customer's bill. Watch the console panel."
start:
  files:
    script.js: "// Mama Grace's Duka: a customer's bill\nconst breadPrice = 60;\n\n"
tasks:
  - id: "qty"
    text: "Create a variable breadQty with the value 3."
    check: "js_var:breadQty=3"
  - id: "sugar"
    text: "Create sugarPrice = 180 and sugarQty = 2."
    check: "js_var:sugarPrice=180,sugarQty=2"
  - id: "total"
    text: "Calculate total = (breadPrice × breadQty) + (sugarPrice × sugarQty)."
    check: "js_var:total=540"
  - id: "log"
    text: "Show \"Total: 540\" in the console."
    check: "console_contains:Total: 540"
  - id: "comment"
    text: "Add a comment explaining what your code does."
    check: "js_has_comment"
:::

:::quiz
- q: "Which keyword makes a variable you can change later?"
  options: ["let", "const", "var-change"]
  answer: "let"
  why: "const values don't change."
- q: "What does console.log(\"Hi\") do?"
  options: ["Shows Hi in the console", "Shows a pop-up", "Deletes the page"]
  answer: "Shows Hi in the console"
  why: "The console is for developers."
- q: "If price = 60 and qty = 3, what is price * qty?"
  options: ["180", "63", "603"]
  answer: "180"
  why: "* means multiply."
- q: "Where do you link script.js?"
  options: ["At the end of the <body>", "In the <title>", "Inside style.css"]
  answer: "At the end of the <body>"
  why: "<script src=\"script.js\"></script> goes at the end of the body."
- q: "What does // start in JavaScript?"
  options: ["A comment for humans", "A new web address", "A maths sum"]
  answer: "A comment for humans"
  why: "The computer ignores comments."
- q: "Your code stops working. Where does the browser show the error and line number?"
  options: ["In the console", "In the page title", "In the address bar"]
  answer: "In the console"
  why: "Right-click → Inspect → Console."
:::

:::tutor
Check the maths: 60 × 3 = 180; 180 × 2 = 360; total 540. Teach learners to read error messages calmly, starting with the line number.
:::

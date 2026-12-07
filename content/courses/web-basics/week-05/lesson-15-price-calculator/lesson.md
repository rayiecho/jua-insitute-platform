---
id: "web-w05-l15"
course: "web-basics"
week: 5
order: 15
title: "A small price calculator"
goal: "You will read numbers from inputs, calculate, use if/else, and show the result."
duration_min: 15
status: "draft"
glossary:
  - en: "calculator"
    sw: "kikokotoo"
  - en: "input"
    sw: "kisanduku cha kuandika"
  - en: "condition"
    sw: "sharti"
  - en: "discount"
    sw: "punguzo"
---

:::video
script: video-script.md
:::

:::text
Let's build a calculator for a print shop: price = pages × price per page, with a **discount** for big orders.

**Read an input:**

```js
const pagesInput = document.querySelector("#pages");
let pages = Number(pagesInput.value);   // inputs give text; Number() makes it a number
```

**if / else** makes decisions:

```js
let total = pages * 10;

if (pages >= 100) {
  total = total * 0.9;        // 10% discount
} else if (pages <= 0) {
  total = 0;
}
```

- Compare with `>`, `<`, `>=`, `<=`, `===` (equal), `!==` (not equal).

**Show the result:**

```js
result.textContent = `Total: KSh ${total}`;
```

**Check for bad input:** what if someone types nothing, or a negative number? Good code handles it:

```js
if (pages <= 0 || Number.isNaN(pages)) {
  result.textContent = "Please enter a number of pages.";
}
```

`||` means **or**; `&&` means **and**.
:::

:::illustration
src: images/calculator.webp
alt: "A print shop owner using a simple price calculator website"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A cheerful print shop owner behind a counter with a printer and stacks of paper, a customer watching as he types a number into a simple calculator on a tablet."
:::

:::tip
Test with normal numbers, 0, a big number, and an empty box. Good developers try to break their own code.
:::

:::try
type: code-editor
mode: "html-css-js"
instructions: "Build the print shop calculator: 10 shillings a page, 10% off for 100 pages or more (example prices)."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>Print calculator</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Print price calculator</h1>\n  <label for=\"pages\">Number of pages</label>\n  <input type=\"number\" id=\"pages\" min=\"0\">\n  <button id=\"calc\">Calculate</button>\n  <p id=\"result\"></p>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; }\ninput, button { font-size: 18px; padding: 10px; }\n"
    script.js: "const pricePerPage = 10;\n\n"
tasks:
  - id: "basic"
    text: "When Calculate is clicked, show the total for the pages typed. Test with 20 pages (should be KSh 200)."
    check: "calc_test:20->200"
  - id: "discount"
    text: "Give 10% off for 100 pages or more. Test with 150 pages (should be KSh 1350)."
    check: "calc_test:150->1350"
  - id: "edge"
    text: "Test exactly 100 pages (should be KSh 900)."
    check: "calc_test:100->900"
  - id: "bad"
    text: "If the box is empty or 0, show a helpful message instead of a total."
    check: "calc_test:empty->message"
:::

:::quiz
- q: "Why use Number(input.value)?"
  options: ["Inputs give text; Number() turns it into a number", "To delete the value", "To make it bold"]
  answer: "Inputs give text; Number() turns it into a number"
  why: "\"20\" + 1 would be \"201\"!"
- q: "150 pages at 10 each, with 10% off. What's the total?"
  options: ["1,350", "1,500", "150"]
  answer: "1,350"
  why: "1,500 × 0.9 = 1,350."
- q: "What does || mean in JavaScript?"
  options: ["or", "and", "not"]
  answer: "or"
  why: "&& means and."
- q: "What does if (pages >= 100) check?"
  options: ["Whether pages is 100 or more", "Whether pages is exactly 10", "Whether pages is empty"]
  answer: "Whether pages is 100 or more"
  why: ">= means greater than or equal to."
- q: "What does && mean in JavaScript?"
  options: ["And", "Or", "Not"]
  answer: "And"
  why: "|| means or; && means and."
- q: "Which inputs should you test your calculator with?"
  options: ["Normal numbers, 0, a big number and an empty box", "Only the number 10", "Only numbers that work"]
  answer: "Normal numbers, 0, a big number and an empty box"
  why: "Good code handles bad input too."
:::

:::tutor
Check maths: 20 × 10 = 200; 150 × 10 = 1,500 × 0.9 = 1,350; 100 × 10 = 1,000 × 0.9 = 900. Use the learner's currency in the output text; the checker looks for the number only.
:::

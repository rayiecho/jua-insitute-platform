---
id: "web-w03-l08"
course: "web-basics"
week: 3
order: 8
title: "Spacing: the box model"
goal: "You will control space around elements with padding, border and margin."
duration_min: 15
status: "draft"
glossary:
  - en: "space"
    sw: "nafasi"
  - en: "border"
    sw: "mpaka"
  - en: "box"
    sw: "kisanduku"
  - en: "width"
    sw: "upana"
---

:::video
script: video-script.md
:::

:::text
Every element is a **box** with 4 layers, from inside to outside:

1. **Content**: the text or image.
2. **Padding**: space **inside** the box, around the content.
3. **Border**: a line around the padding.
4. **Margin**: space **outside** the box, between it and other boxes.

```css
section {
  padding: 20px;
  border: 2px solid #E8A93C;
  border-radius: 12px;
  margin: 16px 0;
  max-width: 600px;
}
```

- `padding: 20px;` = 20px on all 4 sides.
- `margin: 16px 0;` = 16px top and bottom, 0 left and right.
- `border-radius` makes **rounded corners**.
- `max-width` stops lines becoming too long on big screens.

**Centre a box:** `margin: 0 auto;` (with a width or max-width).

Add this at the top of your CSS. It makes widths easier to predict:

```css
* { box-sizing: border-box; }
```
:::

:::illustration
src: images/box-model.webp
alt: "Nested boxes like a gift box showing content, padding, border and margin"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A gift inside a box: the gift in the centre, soft cushioning around it, a golden ribbon border around the cushioning, and empty space around the whole box on a table."
:::

:::tip
Right-click a page and choose Inspect. The browser shows each box's padding (green) and margin (orange).
:::

:::try
type: code-editor
mode: "html-css"
instructions: "Use the box model to make two sections look like cards."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Cards</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <section>\n    <h2>Typing</h2>\n    <p>Learn to type fast.</p>\n  </section>\n  <section>\n    <h2>Internet</h2>\n    <p>Search safely.</p>\n  </section>\n</body>\n</html>\n"
    style.css: "* { box-sizing: border-box; }\n"
tasks:
  - id: "padding"
    text: "Give each section padding of at least 16px."
    check: "css_rule:section{padding>=16px}"
  - id: "border"
    text: "Add a border and rounded corners."
    check: "css_rule:section{border,border-radius}"
  - id: "margin"
    text: "Add margin so the cards don't touch."
    check: "css_rule:section{margin}"
  - id: "centre"
    text: "Give sections a max-width and centre them."
    check: "css_rule:section{max-width,margin=*auto}"
:::

:::quiz
- q: "Which is space INSIDE the border?"
  options: ["padding", "margin", "border"]
  answer: "padding"
  why: "Padding is inside; margin is outside."
- q: "What does \"border-radius\" do?"
  options: ["Rounds the corners", "Makes the border thicker", "Adds a shadow"]
  answer: "Rounds the corners"
  why: "Try 12px for soft corners."
- q: "How do you centre a box with a max-width?"
  options: ["margin: 0 auto;", "padding: center;", "align: middle;"]
  answer: "margin: 0 auto;"
  why: "Auto margins share the space equally."
- q: "Which layer is the space OUTSIDE the box?"
  options: ["Margin", "Padding", "Border"]
  answer: "Margin"
  why: "Margin separates the box from other boxes."
- q: "What does border-radius do?"
  options: ["Makes rounded corners", "Makes the border thicker", "Centres the box"]
  answer: "Makes rounded corners"
  why: "border-radius: 12px; rounds the corners."
- q: "Why use max-width on a box?"
  options: ["So lines don't get too long on big screens", "So the box disappears on phones", "So text becomes bold"]
  answer: "So lines don't get too long on big screens"
  why: "Long lines are hard to read."
:::

:::tutor
The simulator can show a box-model overlay when the learner taps an element. Encourage experimenting with numbers.
:::

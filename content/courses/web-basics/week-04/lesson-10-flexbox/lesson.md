---
id: "web-w04-l10"
course: "web-basics"
week: 4
order: 10
title: "Layout with flexbox"
goal: "You will place boxes side by side, space them out and centre them with flexbox."
duration_min: 15
status: "draft"
glossary:
  - en: "layout"
    sw: "mpangilio"
  - en: "row"
    sw: "mstari"
  - en: "column"
    sw: "safu"
  - en: "centre"
    sw: "katikati"
---

:::video
script: video-script.md
:::

:::text
By default, boxes stack **on top of each other**. **Flexbox** lets you put them **side by side** and control the space.

Put `display: flex;` on the **parent** (the box around them):

```html
<div class="cards">
  <section class="card">Typing</section>
  <section class="card">Internet</section>
  <section class="card">Google Docs</section>
</div>
```

```css
.cards {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.card {
  flex: 1 1 200px;
}
```

- `gap`: space **between** the boxes.
- `flex-wrap: wrap`: boxes move to a new line when there isn't room (important on phones!).
- `flex: 1 1 200px`: each card is about 200px, and grows or shrinks to fill the space.

**Line things up:**

- `justify-content: space-between;` (spread out) / `center;` (in the middle)
- `align-items: center;` (centre vertically)

A common use: a **header** with the logo on the left and the menu on the right:

```css
header { display: flex; justify-content: space-between; align-items: center; }
```
:::

:::illustration
src: images/flexbox.webp
alt: "Three cards sliding side by side on a laptop and stacking on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A laptop screen showing three rounded cards side by side and, next to it, a phone screen showing the same three cards stacked on top of each other, gold arrows showing them moving."
:::

:::tip
Flexbox goes on the parent, not on the children. That's the most common mistake.
:::

:::try
type: code-editor
mode: "html-css"
instructions: "Lay out a header and three course cards with flexbox."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <title>Layout</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <header>\n    <h1>Jua Hub</h1>\n    <nav><a href=\"#courses\">Courses</a> <a href=\"#contact\">Contact</a></nav>\n  </header>\n  <div class=\"cards\">\n    <section class=\"card\"><h2>Typing</h2></section>\n    <section class=\"card\"><h2>Internet</h2></section>\n    <section class=\"card\"><h2>Google Docs</h2></section>\n  </div>\n</body>\n</html>\n"
    style.css: "* { box-sizing: border-box; }\nbody { font-family: Arial, sans-serif; margin: 0; padding: 16px; }\n.card { border: 2px solid #E8A93C; border-radius: 12px; padding: 16px; }\n"
  preview_widths: [360, 1024]
tasks:
  - id: "header"
    text: "Make the header a flex row with the title left and the menu right, centred vertically."
    check: "css_rule:header{display=flex,justify-content=space-between,align-items=center}"
  - id: "cards"
    text: "Put the cards side by side with a gap."
    check: "css_rule:.cards{display=flex,gap}"
  - id: "wrap"
    text: "Add flex-wrap and a flex size so cards stack on a phone."
    check: "css_rule:.cards{flex-wrap=wrap}"
  - id: "phone"
    text: "Switch the preview to phone width (360px). Do the cards stack?"
    check: "layout_stacks_at:360"
:::

:::quiz
- q: "Where does display: flex go?"
  options: ["On the parent box", "On each child", "On the <head>"]
  answer: "On the parent box"
  why: "The parent controls its children's layout."
- q: "Which property adds space between flex items?"
  options: ["gap", "padding", "border"]
  answer: "gap"
  why: "gap is space between items."
- q: "Why add flex-wrap: wrap?"
  options: ["So items move to a new line on small screens", "To add a border", "To change colours"]
  answer: "So items move to a new line on small screens"
  why: "Very important for phones."
- q: "What does justify-content: space-between; do?"
  options: ["Spreads the boxes out across the row", "Stacks the boxes on top of each other", "Makes the boxes bigger"]
  answer: "Spreads the boxes out across the row"
  why: "center puts them in the middle; space-between spreads them."
- q: "Which centres flex items up and down (vertically)?"
  options: ["align-items: center;", "gap: center;", "flex-wrap: center;"]
  answer: "align-items: center;"
  why: "align-items lines items up across the row."
- q: "Without flexbox, how do boxes sit?"
  options: ["On top of each other", "Side by side", "In a circle"]
  answer: "On top of each other"
  why: "display: flex puts them side by side."
- q: "What does justify-content: center; do?"
  options: ["Puts the boxes in the middle of the row", "Hides the boxes", "Makes the boxes red"]
  answer: "Puts the boxes in the middle of the row"
  why: "space-between spreads them out instead."
:::

:::tutor
The preview has a width switcher (360px phone, 1024px laptop). Encourage learners to check both after every change.
:::

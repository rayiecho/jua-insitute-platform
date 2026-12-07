---
id: "web-w03-l09"
course: "web-basics"
week: 3
order: 9
title: "Classes and ids"
goal: "You will style specific elements with classes and ids, and make a button-style link."
duration_min: 15
status: "draft"
glossary:
  - en: "class"
    sw: "kundi"
  - en: "id"
    sw: "kitambulisho"
  - en: "selector"
    sw: "kichaguzi"
  - en: "hover"
    sw: "kuelea juu"
---

:::video
script: video-script.md
:::

:::text
Styling `p` changes **every** paragraph. To style only **some** elements, use a **class**:

```html
<p class="price">KSh 500 a month</p>
<a class="button" href="https://wa.me/254700000000">Join on WhatsApp</a>
```

```css
.price {
  font-weight: bold;
  color: #C97A2B;
}

.button {
  display: inline-block;
  background: #E8A93C;
  color: #17140F;
  padding: 12px 20px;
  border-radius: 8px;
  text-decoration: none;
}

.button:hover {
  background: #C97A2B;
}
```

- **Class:** `class="price"` in HTML, `.price` in CSS. Can be used on **many** elements.
- **Id:** `id="contact"` in HTML, `#contact` in CSS. Must be **unique** (one per page). Best for jump links and JavaScript.
- `:hover` styles an element when the mouse is over it.

**Name classes by what they are**, not how they look: `.price` ✅, `.orange-text` ❌.
:::

:::illustration
src: images/buttons.webp
alt: "A web page with bright, rounded buttons that look easy to tap"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A phone screen showing a simple page with two big rounded golden buttons, a finger about to tap one, soft shadows, a warm cream background."
:::

:::tip
Buttons on phones should be big: at least about 44px tall, so fingers can tap them easily.
:::

:::try
type: code-editor
mode: "html-css"
instructions: "Use classes to style prices and a button."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Courses</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Our courses</h1>\n  <p>IT Fundamentals</p>\n  <p>KSh 500 a month</p>\n  <p>Google Workspace</p>\n  <p>KSh 500 a month</p>\n  <a href=\"https://wa.me/254700000000\">Join on WhatsApp</a>\n</body>\n</html>\n"
    style.css: "* { box-sizing: border-box; }\nbody { font-family: Arial, sans-serif; }\n"
tasks:
  - id: "class"
    text: "Add class=\"price\" to both price paragraphs."
    check: "html_count:p.price=2"
  - id: "price"
    text: "Style .price in CSS (bold, and a colour)."
    check: "css_rule:.price{font-weight,color}"
  - id: "button"
    text: "Add class=\"button\" to the link and style it like a button (background, padding, border-radius, no underline)."
    check: "css_rule:.button{background|background-color,padding,border-radius,text-decoration}"
  - id: "hover"
    text: "Add a :hover style for the button."
    check: "css_rule:.button:hover{*}"
:::

:::quiz
- q: "How do you select class=\"price\" in CSS?"
  options: [".price", "#price", "price"]
  answer: ".price"
  why: "A dot for classes."
- q: "How many elements can share the same id?"
  options: ["Only one", "As many as you like", "Exactly two"]
  answer: "Only one"
  why: "Ids must be unique."
- q: "Which class name is better?"
  options: [".price", ".orange-big-text", ".x1"]
  answer: ".price"
  why: "Name by what it is."
- q: "How do you select id=\"contact\" in CSS?"
  options: ["#contact", ".contact", "contact"]
  answer: "#contact"
  why: "# is for ids, . is for classes."
- q: "What does .button:hover style?"
  options: ["The button when the mouse is over it", "Every button on every site", "The button after it is clicked twice"]
  answer: "The button when the mouse is over it"
  why: ":hover applies while the pointer is on it."
- q: "About how tall should a button be on a phone?"
  options: ["About 44px or more", "About 10px", "Exactly 1px"]
  answer: "About 44px or more"
  why: "Big buttons are easy to tap with a finger."
:::

:::tutor
Watch for missing dots in CSS class selectors and spaces in class names.
:::

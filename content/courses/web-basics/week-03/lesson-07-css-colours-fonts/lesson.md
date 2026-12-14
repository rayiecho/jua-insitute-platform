---
id: "web-w03-l07"
course: "web-basics"
week: 3
order: 7
title: "CSS: colours and fonts"
goal: "You will link a CSS file and change colours, backgrounds, fonts and text sizes."
duration_min: 15
status: "draft"
glossary:
  - en: "style"
    sw: "mtindo"
  - en: "colour"
    sw: "rangi"
  - en: "font"
    sw: "aina ya herufi"
  - en: "rule"
    sw: "kanuni"
---

:::video
script: video-script.md
:::

:::text
**CSS** goes in a separate file, `style.css`, linked in the `<head>`:

```html
<link rel="stylesheet" href="style.css">
```

**A CSS rule:**

```css
h1 {
  color: #C97A2B;
  font-size: 32px;
}
```

- `h1` is the **selector** (what to style).
- `color` is a **property**; `#C97A2B` is its **value**. End each line with `;`.

**Colours:** names (`red`, `white`), hex codes (`#E8A93C`), or `rgb(232, 169, 60)`.

**Useful properties:**

```css
body {
  background-color: #FFF6E5;
  font-family: Arial, sans-serif;
  font-size: 18px;
  line-height: 1.6;
  color: #17140F;
}
```

**Contrast:** dark text on a light background (or the opposite) is easiest to read, especially in bright sunlight.
:::

:::illustration
src: images/css-colours.webp
alt: "A painter's palette next to a website changing colours"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A wooden painter's palette with gold, amber and charcoal paint beside a laptop screen where a simple web page is being painted in the same colours."
:::

:::tip
Pick 2 or 3 colours for your whole site and stick to them. It looks more professional.
:::

:::try
type: code-editor
mode: "html-css"
instructions: "Style the Jua Hub page with CSS. First link style.css in the <head> of index.html, then write your CSS in style.css. Do the steps below in order: each one turns green when the preview shows it."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Jua Hub</title>\n</head>\n<body>\n  <h1>Jua Hub</h1>\n  <p>Computer lessons in Ogwedhi.</p>\n</body>\n</html>\n"
    style.css: ""
tasks:
  - id: "link"
    text: "Link style.css in the <head>."
    check: "html_has:head link[href=style.css]"
  - id: "bg"
    text: "Give the body a light background colour."
    check: "css_rule:body{background-color|background}"
  - id: "h1"
    text: "Give the h1 a colour of your choice."
    check: "css_rule:h1{color}"
  - id: "font"
    text: "Set the body font-family and a font-size of at least 16px."
    check: "css_rule:body{font-family,font-size>=16px}"
  - id: "contrast"
    text: "Make sure text and background have good contrast."
    check: "contrast_ok:body"
:::

:::quiz
- q: "In \"h1 { color: red; }\", what is h1?"
  options: ["The selector", "The value", "The property"]
  answer: "The selector"
  why: "It chooses what to style."
- q: "Where do you link the CSS file?"
  options: ["In the <head>", "In the <footer>", "After </html>"]
  answer: "In the <head>"
  why: "With <link rel=\"stylesheet\">."
- q: "Which is easiest to read in sunlight?"
  options: ["Dark text on a light background", "Yellow text on white", "Grey text on grey"]
  answer: "Dark text on a light background"
  why: "Good contrast helps everyone."
- q: "In color: #C97A2B; what is #C97A2B?"
  options: ["The value", "The property", "The selector"]
  answer: "The value"
  why: "color is the property; #C97A2B is its value."
- q: "What goes at the end of each line of CSS?"
  options: [";", ".", ","]
  answer: ";"
  why: "A semicolon ends each property: value pair."
- q: "How many colours should a simple website use?"
  options: ["2 or 3, used everywhere", "A different colour on each page", "As many as possible"]
  answer: "2 or 3, used everywhere"
  why: "A few colours, used the same way, look professional."
:::

:::tutor
contrast_ok uses the WCAG AA ratio (4.5:1 for normal text). Explain it simply: "Can you read it easily outside in the sun?"
:::

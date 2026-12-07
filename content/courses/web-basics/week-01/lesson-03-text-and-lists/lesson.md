---
id: "web-w01-l03"
course: "web-basics"
week: 1
order: 3
title: "Headings, text and lists"
goal: "You will use headings h1 to h3, bold and italic text, and bulleted and numbered lists."
duration_min: 15
status: "draft"
glossary:
  - en: "heading"
    sw: "kichwa"
  - en: "paragraph"
    sw: "aya"
  - en: "list"
    sw: "orodha"
  - en: "bold"
    sw: "herufi nzito"
---

:::video
script: video-script.md
:::

:::text
**Headings:** `<h1>` to `<h6>`. Use **one** `<h1>` per page (the main title), then `<h2>` for sections, `<h3>` for smaller parts.

**Text:**

- `<p>`: paragraph
- `<strong>`: **important** (bold)
- `<em>`: *emphasis* (italic)
- `<br>`: line break (no closing tag)

**Lists:**

```html
<h2>Our services</h2>
<ul>
  <li>Typing lessons</li>
  <li>Printing</li>
  <li>Internet</li>
</ul>

<h2>How to join</h2>
<ol>
  <li>Visit the hub</li>
  <li>Register</li>
  <li>Start learning</li>
</ol>
```

- `<ul>` = **unordered** list (bullets). `<ol>` = **ordered** list (numbers).
- Each item is an `<li>` (list item).

Headings aren't just for size: search engines and screen readers use them to understand your page.
:::

:::illustration
src: images/lists.webp
alt: "A shop owner's handwritten list next to the same list on a computer screen"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A wooden counter with a handwritten paper list of items beside a laptop showing a neat bulleted list, a shopkeeper looking between them happily."
:::

:::tip
Don't pick a heading because of its size. Pick it because of its importance. CSS can change the size later.
:::

:::try
type: code-editor
mode: "html"
instructions: "Make a simple page for a local business (real or invented)."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>My business</title>\n</head>\n<body>\n\n</body>\n</html>\n"
tasks:
  - id: "h1"
    text: "Add one <h1> with the business name."
    check: "html_count:h1=1"
  - id: "h2"
    text: "Add an <h2> \"Our products\" and a <ul> with at least 3 <li> items."
    check: "html_count:ul li>=3"
  - id: "ol"
    text: "Add an <h2> \"How to order\" and an <ol> with 3 steps."
    check: "html_count:ol li>=3"
  - id: "strong"
    text: "Make one important phrase bold with <strong>."
    check: "html_has:strong"
:::

:::quiz
- q: "Which list has numbers?"
  options: ["<ol>", "<ul>", "<li>"]
  answer: "<ol>"
  why: "ol = ordered list."
- q: "How many <h1> headings should a page usually have?"
  options: ["One", "As many as you like", "None"]
  answer: "One"
  why: "One main title per page."
- q: "What tag is each list item?"
  options: ["<li>", "<item>", "<list>"]
  answer: "<li>"
  why: "li = list item."
- q: "Which tag makes text important (bold)?"
  options: ["<strong>", "<em>", "<br>"]
  answer: "<strong>"
  why: "<em> is for emphasis (italic); <br> is a line break."
- q: "Which tag has no closing tag?"
  options: ["<br>", "<p>", "<li>"]
  answer: "<br>"
  why: "<br> just breaks the line."
- q: "How should you choose a heading level?"
  options: ["By how important it is", "By how big it looks", "By its colour"]
  answer: "By how important it is"
  why: "CSS can change the size later; the level shows importance."
:::

:::tutor
Encourage real local businesses: a salon, a duka, a tailor, a hub. Watch for <li> outside <ul>/<ol>.
:::

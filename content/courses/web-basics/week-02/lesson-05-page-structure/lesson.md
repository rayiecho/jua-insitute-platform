---
id: "web-w02-l05"
course: "web-basics"
week: 2
order: 5
title: "Organising a page"
goal: "You will organise a page with header, nav, main, section and footer."
duration_min: 15
status: "draft"
glossary:
  - en: "header"
    sw: "kichwa cha ukurasa"
  - en: "menu (nav)"
    sw: "menyu"
  - en: "section"
    sw: "sehemu"
  - en: "footer"
    sw: "sehemu ya chini"
---

:::video
script: video-script.md
:::

:::text
Most websites have the same parts. HTML has **meaningful** tags for them:

```html
<body>
  <header>
    <h1>Jua Institute</h1>
    <nav>
      <a href="#courses">Courses</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>

  <main>
    <section id="courses">
      <h2>Courses</h2>
      <p>IT Fundamentals, Google Workspace...</p>
    </section>
    <section id="contact">
      <h2>Contact</h2>
      <p>Ogwedhi, Muhoroni, Kisumu County</p>
    </section>
  </main>

  <footer>
    <p>© 2026 Jua Institute</p>
  </footer>
</body>
```

- `<header>`: top of the page (logo, title, menu).
- `<nav>`: the main menu.
- `<main>`: the main content (one per page).
- `<section>`: a part of the content, with its own heading.
- `<footer>`: bottom (contact, copyright).

**Jump links:** `href="#contact"` jumps to the element with `id="contact"` on the same page.

`<div>` is a box with no meaning. Use it only when no meaningful tag fits.
:::

:::illustration
src: images/structure.webp
alt: "A web page drawn like a house with labelled floors"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly illustration of a tall narrow house where each floor looks like part of a web page: a roof with a sign, a floor of doorways like a menu, two big middle rooms, and a ground floor with a mailbox."
:::

:::tip
Sketch your page on paper first: header, sections, footer. Then write the HTML.
:::

:::try
type: code-editor
mode: "html"
instructions: "Organise a one-page site into proper parts."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>My site</title>\n</head>\n<body>\n\n</body>\n</html>\n"
tasks:
  - id: "header"
    text: "Add a <header> with an <h1> and a <nav> with 2 jump links."
    check: "html_has:header nav a[href^=#]"
  - id: "main"
    text: "Add a <main> with 2 <section> elements, each with an id and an <h2>."
    check: "html_count:main section[id] h2>=2"
  - id: "jump"
    text: "Make the nav links match the section ids, then test them in the preview."
    check: "jump_links_work"
  - id: "footer"
    text: "Add a <footer> with © 2026 and your name."
    check: "html_has:footer"
:::

:::quiz
- q: "Which tag holds the main menu?"
  options: ["<nav>", "<footer>", "<menu-bar>"]
  answer: "<nav>"
  why: "nav = navigation."
- q: "href=\"#contact\" jumps to..."
  options: ["The element with id=\"contact\"", "Another website", "The phone dialler"]
  answer: "The element with id=\"contact\""
  why: "# means on this page."
- q: "When should you use <div>?"
  options: ["When no meaningful tag fits", "Always", "Never"]
  answer: "When no meaningful tag fits"
  why: "Prefer meaningful tags."
- q: "Which tag holds the copyright and contact details at the bottom?"
  options: ["<footer>", "<header>", "<nav>"]
  answer: "<footer>"
  why: "The footer is the bottom of the page."
- q: "How many <main> elements should a page have?"
  options: ["One", "Two", "As many as you like"]
  answer: "One"
  why: "<main> holds the main content, once per page."
- q: "What should every <section> have?"
  options: ["Its own heading", "A picture", "A footer"]
  answer: "Its own heading"
  why: "A section is a part of the content with a heading."
:::

:::tutor
The © symbol can be typed as &copy; in HTML. Encourage paper sketches before coding.
:::
